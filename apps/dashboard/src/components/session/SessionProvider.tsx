'use client';

import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';
import {
  NO_CHANGES,
  applyChanges,
  lowStockLines,
  stockAt,
  toPackAfter,
  type SessionChanges,
} from '@/lib/data/rules';
import type { SessionBaseline } from '@/types/session';
import type { StockAdjustment, StockLine } from '@/types/inventory';
import type { NewBooking } from '@/types/booking';
import type { NewCustomer } from '@/types/customer';
import type { NavBadges } from '@/types/nav';
import type { NewOrder, PackedOrder } from '@/types/order';
import type { GoodsReceipt } from '@/types/receipt';
import { mergeReceipts, receiptAdjustments } from '@/lib/data/receiptRules';

/*
 * Changes made in this browser session: orders packed, stock adjusted, goods received, and
 * customers, bookings and orders created. They live in memory
 * only (TODO(api): send them to the API instead), so a reload restores the mock values. Every
 * figure that depends on them is recomputed with src/lib/data/rules.ts from the baseline the
 * admin layout got from the data layer, so the Orders list, Overview, Inventory, Products and
 * the rail badges agree within the session.
 */

type Action =
  | { type: 'pack'; order: PackedOrder }
  | { type: 'adjust'; adjustment: StockAdjustment }
  | { type: 'receipt'; receipt: GoodsReceipt; receive: boolean }
  | { type: 'customer'; customer: NewCustomer }
  | { type: 'booking'; booking: NewBooking }
  | { type: 'order'; order: NewOrder }
  | { type: 'clear' };

function reducer(state: SessionChanges, action: Action): SessionChanges {
  if (action.type === 'pack')
    return { ...state, packed: { ...state.packed, [action.order.id]: action.order } };
  if (action.type === 'clear') return NO_CHANGES;
  if (action.type === 'adjust')
    return { ...state, adjustments: [...state.adjustments, action.adjustment] };
  if (action.type === 'customer')
    return { ...state, customers: [...state.customers, action.customer] };
  if (action.type === 'booking') return { ...state, bookings: [...state.bookings, action.booking] };
  if (action.type === 'order') return { ...state, orders: [...state.orders, action.order] };
  // A receipt is received once: only then do its lines go into stock.
  const { receipt, receive } = action;
  if (state.receipts[receipt.id]?.status === 'received') return state;
  return {
    ...state,
    receipts: { ...state.receipts, [receipt.id]: receipt },
    adjustments: receive
      ? [...state.adjustments, ...receiptAdjustments(receipt)]
      : state.adjustments,
  };
}

interface SessionValue {
  baseline: SessionBaseline;
  changes: SessionChanges;
  packOrder: (order: PackedOrder) => void;
  adjustStock: (adjustment: StockAdjustment) => void;
  /**
   * Saves a new or draft receipt in the session. When it is received (status received and it was
   * a draft or new until now), its lines are added to on-hand stock at its location.
   */
  saveReceipt: (receipt: GoodsReceipt) => void;
  /** Adds a customer (Add customer). */
  addCustomer: (customer: NewCustomer) => void;
  /** Adds a booking (New booking). It needs staff until someone is assigned. */
  addBooking: (booking: NewBooking) => void;
  /** Adds an order (Create order). It is to pack and reserves its units in the main warehouse. */
  addOrder: (order: NewOrder) => void;
  /** Forgets every change (sign out). */
  clear: () => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({
  baseline,
  children,
}: {
  baseline: SessionBaseline;
  children: ReactNode;
}) {
  const [changes, dispatch] = useReducer(reducer, NO_CHANGES);
  const value = useMemo<SessionValue>(
    () => ({
      baseline,
      changes,
      packOrder: (order) => dispatch({ type: 'pack', order }),
      adjustStock: (adjustment) => dispatch({ type: 'adjust', adjustment }),
      saveReceipt: (receipt) =>
        dispatch({ type: 'receipt', receipt, receive: receipt.status === 'received' }),
      addCustomer: (customer) => dispatch({ type: 'customer', customer }),
      addBooking: (booking) => dispatch({ type: 'booking', booking }),
      addOrder: (order) => dispatch({ type: 'order', order }),
      clear: () => dispatch({ type: 'clear' }),
    }),
    [baseline, changes],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider (AppShell)');
  return value;
}

/** Stock lines with this session's packing and adjustments applied. */
export function useLiveStock(): StockLine[] {
  const { baseline, changes } = useSession();
  return useMemo(() => applyChanges(baseline.stock, changes), [baseline.stock, changes]);
}

/** The stored receipts with the ones recorded or received in this session, newest first. */
export function useLiveReceipts(base: GoodsReceipt[]): GoodsReceipt[] {
  const { changes } = useSession();
  return useMemo(() => mergeReceipts(base, Object.values(changes.receipts)), [base, changes]);
}

/** Live available stock and low flag per product id. */
export function useLiveAvailability(): Map<string, { available: number; low: boolean }> {
  const lines = useLiveStock();
  return useMemo(() => {
    const low = new Set(lowStockLines(lines).map((l) => l.productId));
    return new Map(
      lines.map((l) => [
        l.productId,
        {
          available: stockAt(l, 'all').available,
          low: low.has(l.productId),
        },
      ]),
    );
  }, [lines]);
}

/** Orders still to pack: all of them, or today's (Overview). */
export function useToPack(scope: 'all' | 'today', base?: number): number {
  const { baseline, changes } = useSession();
  return scope === 'all'
    ? toPackAfter(base ?? baseline.toPack, baseline.toPackIds, changes)
    : toPackAfter(base ?? baseline.toPackTodayIds.length, baseline.toPackTodayIds, changes);
}

/**
 * What this session adds to the figures that count records: customers added (all joined today,
 * so this month too), orders created (all placed today), and bookings made for today, with how
 * many of those need staff (all of them: new bookings have none) and the latest start among them.
 */
export function useSessionCounts(): {
  customers: number;
  ordersToday: number;
  bookingsToday: number;
  latestStartToday: string | null;
} {
  const { baseline, changes } = useSession();
  return useMemo(() => {
    const today = changes.bookings.filter((b) => b.date === baseline.today);
    return {
      customers: changes.customers.length,
      ordersToday: changes.orders.length,
      bookingsToday: today.length,
      latestStartToday:
        today
          .map((b) => b.startTime)
          .sort()
          .at(-1) ?? null,
    };
  }, [baseline.today, changes.customers, changes.orders, changes.bookings]);
}

/** Rail badges with the session applied (the server counts are the starting point). */
export function useLiveBadges(badges: NavBadges): NavBadges {
  const toPack = useToPack('all', badges.orders);
  const low = lowStockLines(useLiveStock()).length;
  // A booking made for today is open (it needs staff).
  const { bookingsToday } = useSessionCounts();
  return { ...badges, bookings: badges.bookings + bookingsToday, orders: toPack, inventory: low };
}
