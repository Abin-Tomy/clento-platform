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
import type { NavBadges } from '@/types/nav';
import type { PackedOrder } from '@/types/order';
import type { GoodsReceipt } from '@/types/receipt';
import { mergeReceipts, receiptAdjustments } from '@/lib/data/receiptRules';

/*
 * Changes made in this browser session: orders packed, stock adjusted and goods received. They live in memory
 * only (TODO(api): send them to the API instead), so a reload restores the mock values. Every
 * figure that depends on them is recomputed with src/lib/data/rules.ts from the baseline the
 * admin layout got from the data layer, so the Orders list, Overview, Inventory, Products and
 * the rail badges agree within the session.
 */

type Action =
  | { type: 'pack'; order: PackedOrder }
  | { type: 'adjust'; adjustment: StockAdjustment }
  | { type: 'receipt'; receipt: GoodsReceipt; receive: boolean }
  | { type: 'clear' };

function reducer(state: SessionChanges, action: Action): SessionChanges {
  if (action.type === 'pack')
    return { ...state, packed: { ...state.packed, [action.order.id]: action.order } };
  if (action.type === 'clear') return NO_CHANGES;
  if (action.type === 'adjust')
    return { ...state, adjustments: [...state.adjustments, action.adjustment] };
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

/** Rail badges with the session applied (the server counts are the starting point). */
export function useLiveBadges(badges: NavBadges): NavBadges {
  const toPack = useToPack('all', badges.orders);
  const low = lowStockLines(useLiveStock()).length;
  return { ...badges, orders: toPack, inventory: low };
}
