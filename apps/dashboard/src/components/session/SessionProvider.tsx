'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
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
import type { AssignedPerson, NewBooking } from '@/types/booking';
import type { Complaint, TicketChange } from '@/types/complaint';
import type { ContractRow } from '@/types/contract';
import type { NewCustomer } from '@/types/customer';
import type { CustomerAppChange } from '@/types/customerApp';
import type { Invoice } from '@/types/finance';
import type { NavBadges } from '@/types/nav';
import type { Driver, NewOrder, PackedOrder } from '@/types/order';
import type { SavedProduct } from '@/types/product';
import type { GoodsReceipt } from '@/types/receipt';
import type { Discount } from '@/types/discount';
import type { CustomerStaffChange, StaffDetail } from '@/types/staff';
import type { StockRequest } from '@/types/request';
import type { StoreBatch, StoreProduct } from '@/types/store';
import type { RolePermissions, TeamMember } from '@/types/team';
import type { PurchaseOrder, Vendor, VendorBill } from '@/types/vendor';
import { NO_APP_CHANGE } from '@/lib/data/customerAppRules';
import { openTicketsAfter } from '@/lib/data/complaintRules';
import { DRIVER_ROLE } from '@/lib/data/staffRules';
import { mergePurchases } from '@/lib/data/purchaseRules';
import { mergeReceipts, receiptAdjustments } from '@/lib/data/receiptRules';
import { mergeRequests } from '@/lib/data/requestRules';

/*
 * Changes made in this browser session: orders packed, stock adjusted, goods received, staff
 * assigned, tickets answered, and every record created. They live in memory only (TODO(api): send them to the API instead), so a reload restores the mock values. Every
 * figure that depends on them is recomputed with src/lib/data/rules.ts from the baseline the
 * admin layout got from the data layer, so the Orders list, Overview, Inventory, Products and
 * the rail badges agree within the session.
 */

type Action =
  | { type: 'pack'; order: PackedOrder }
  | { type: 'adjust'; adjustment: StockAdjustment }
  | { type: 'receipt'; receipt: GoodsReceipt; receive: boolean }
  | { type: 'customer'; customer: NewCustomer }
  | { type: 'customer-app'; id: string; change: Partial<CustomerAppChange> }
  | { type: 'booking'; booking: NewBooking }
  | { type: 'order'; order: NewOrder }
  | { type: 'assign'; bookingId: string; people: AssignedPerson[] }
  | { type: 'contract'; contract: ContractRow }
  | { type: 'staff'; person: StaffDetail }
  | { type: 'ticket'; ticket: Complaint }
  | { type: 'ticket-change'; id: string; change: TicketEdit }
  | { type: 'invoice'; invoice: Invoice }
  | { type: 'remove-invoice'; number: string }
  | { type: 'product'; product: SavedProduct; adjustments: StockAdjustment[] }
  | { type: 'vendor'; vendor: Vendor }
  | { type: 'purchase'; order: PurchaseOrder }
  | { type: 'bill'; bill: VendorBill }
  | { type: 'remove-bill'; id: string }
  | { type: 'store-stock'; batch: StoreBatch; product: StoreProduct | null }
  | { type: 'request'; request: StockRequest; adjustments: StockAdjustment[] }
  | { type: 'discount'; discount: Discount }
  | { type: 'customer-staff'; id: string; change: CustomerStaffChange }
  | { type: 'team'; team: TeamMember[] }
  | { type: 'permissions'; permissions: RolePermissions }
  | { type: 'clear' };

/** One change to a ticket: a new status or assignee, or messages added. */
export interface TicketEdit {
  /** The status it was stored with, for the open count. */
  from: Complaint['status'];
  status?: Complaint['status'];
  assignee?: string;
  add?: Complaint['messages'];
}

function reducer(state: SessionChanges, action: Action): SessionChanges {
  if (action.type === 'pack')
    return { ...state, packed: { ...state.packed, [action.order.id]: action.order } };
  if (action.type === 'clear') return NO_CHANGES;
  if (action.type === 'adjust')
    return { ...state, adjustments: [...state.adjustments, action.adjustment] };
  if (action.type === 'customer')
    return { ...state, customers: [...state.customers, action.customer] };
  if (action.type === 'customer-app') {
    const { id, change } = action;
    const before = state.customerApp[id] ?? NO_APP_CHANGE;
    return {
      ...state,
      customerApp: {
        ...state.customerApp,
        [id]: {
          ...before,
          ...change,
          tasks: { ...before.tasks, ...change.tasks },
          rooms: [...before.rooms, ...(change.rooms ?? [])],
        },
      },
    };
  }
  if (action.type === 'booking') return { ...state, bookings: [...state.bookings, action.booking] };
  if (action.type === 'order') return { ...state, orders: [...state.orders, action.order] };
  if (action.type === 'assign')
    return { ...state, assignments: { ...state.assignments, [action.bookingId]: action.people } };
  if (action.type === 'contract')
    return { ...state, contracts: [...state.contracts, action.contract] };
  if (action.type === 'staff') return { ...state, staff: [...state.staff, action.person] };
  if (action.type === 'ticket') return { ...state, tickets: [...state.tickets, action.ticket] };
  if (action.type === 'ticket-change') {
    const { id, change } = action;
    const before: TicketChange = state.ticketChanges[id] ?? { from: change.from, added: [] };
    return {
      ...state,
      ticketChanges: {
        ...state.ticketChanges,
        [id]: {
          from: before.from,
          status: change.status ?? before.status,
          assignee: change.assignee ?? before.assignee,
          added: change.add ? [...before.added, ...change.add] : before.added,
        },
      },
    };
  }
  if (action.type === 'invoice') return { ...state, invoices: [...state.invoices, action.invoice] };
  if (action.type === 'remove-invoice')
    return { ...state, invoices: state.invoices.filter((i) => i.number !== action.number) };
  if (action.type === 'product')
    return {
      ...state,
      products: { ...state.products, [action.product.id]: action.product },
      adjustments: [...state.adjustments, ...action.adjustments],
    };
  if (action.type === 'vendor')
    return { ...state, vendors: { ...state.vendors, [action.vendor.id]: action.vendor } };
  if (action.type === 'purchase')
    return { ...state, purchases: { ...state.purchases, [action.order.id]: action.order } };
  if (action.type === 'bill') return { ...state, bills: [...state.bills, action.bill] };
  if (action.type === 'remove-bill')
    return { ...state, bills: state.bills.filter((b) => b.id !== action.id) };
  if (action.type === 'store-stock')
    return {
      ...state,
      storeBatches: [...state.storeBatches, action.batch],
      storeProducts: action.product
        ? [...state.storeProducts, action.product]
        : state.storeProducts,
    };
  if (action.type === 'request')
    return {
      ...state,
      requests: { ...state.requests, [action.request.id]: action.request },
      adjustments: [...state.adjustments, ...action.adjustments],
    };
  if (action.type === 'discount')
    return { ...state, discounts: { ...state.discounts, [action.discount.id]: action.discount } };
  if (action.type === 'customer-staff')
    return {
      ...state,
      customerStaff: { ...state.customerStaff, [action.id]: action.change },
    };
  if (action.type === 'team') return { ...state, team: action.team };
  if (action.type === 'permissions') return { ...state, permissions: action.permissions };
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

/** How long a record counts as just added, so its row can be picked out on the next page. */
const FRESH_MS = 4000;

interface SessionValue {
  baseline: SessionBaseline;
  changes: SessionChanges;
  /** The id of the record just added; null a few seconds later. */
  freshId: string | null;
  packOrder: (order: PackedOrder) => void;
  adjustStock: (adjustment: StockAdjustment) => void;
  /**
   * Saves a new or draft receipt in the session. When it is received (status received and it was
   * a draft or new until now), its lines are added to on-hand stock at its location.
   */
  saveReceipt: (receipt: GoodsReceipt) => void;
  /** Adds a customer (Add customer). */
  addCustomer: (customer: NewCustomer) => void;
  /**
   * Keeps what was changed on a customer's page: corrected business details, tasks (added to the
   * ones changed before, by id), rooms added.
   */
  changeCustomerApp: (id: string, change: Partial<CustomerAppChange>) => void;
  /** Adds a booking (New booking). It needs staff until someone is assigned. */
  addBooking: (booking: NewBooking) => void;
  /** Adds an order (Create order). It is to pack and reserves its units in the main warehouse. */
  addOrder: (order: NewOrder) => void;
  /** Puts people on a booking (Assign staff): it is no longer waiting for staff. */
  assignStaff: (bookingId: string, people: AssignedPerson[]) => void;
  /** Adds a contract (New contract). */
  addContract: (contract: ContractRow) => void;
  /** Adds a person (Add staff). */
  addStaff: (person: StaffDetail) => void;
  /** Adds a ticket (New ticket). */
  addTicket: (ticket: Complaint) => void;
  /** Changes a ticket's status or assignee, or adds messages to it. */
  changeTicket: (id: string, change: TicketEdit) => void;
  /** Saves a draft invoice (Create invoice). */
  addInvoice: (invoice: Invoice) => void;
  /** Deletes a draft invoice. */
  removeInvoice: (number: string) => void;
  /** Saves a product (Add or Edit product) and the changes to its stock. */
  saveProduct: (product: SavedProduct, adjustments: StockAdjustment[]) => void;
  /** Adds or changes a vendor. */
  saveVendor: (vendor: Vendor) => void;
  /** Places an order with a vendor, or changes one (status, transit, tracking). */
  savePurchase: (order: PurchaseOrder) => void;
  /** Adds a vendor's bill (a PDF kept in this tab). */
  addBill: (bill: VendorBill) => void;
  removeBill: (id: string) => void;
  /** Puts a scanned batch on a store's shelves, with the store's own product when it is new. */
  addStoreStock: (batch: StoreBatch, product: StoreProduct | null) => void;
  /**
   * Keeps a stock request made or answered here. adjustments: the units that leave the warehouses
   * when it is sent to a store.
   */
  saveRequest: (request: StockRequest, adjustments?: StockAdjustment[]) => void;
  /** Adds or changes a discount. */
  saveDiscount: (discount: Discount) => void;
  /** Records an enrolment or an invitation of a customer's staff member. */
  changeCustomerStaff: (id: string, change: CustomerStaffChange) => void;
  /** Keeps the team as changed in Settings (mock mode). */
  setTeam: (team: TeamMember[]) => void;
  /** Keeps the role permissions saved in Settings (mock mode). */
  setPermissions: (permissions: RolePermissions) => void;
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
  const [freshId, setFreshId] = useState<string | null>(null);
  const freshTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(freshTimer.current), []);
  /** Dispatches a change that adds a record, and marks the record as just added. */
  const add = useCallback((id: string | number, action: Action) => {
    dispatch(action);
    setFreshId(String(id));
    clearTimeout(freshTimer.current);
    freshTimer.current = setTimeout(() => setFreshId(null), FRESH_MS);
  }, []);
  const value = useMemo<SessionValue>(
    () => ({
      baseline,
      changes,
      freshId,
      packOrder: (order) => dispatch({ type: 'pack', order }),
      adjustStock: (adjustment) => dispatch({ type: 'adjust', adjustment }),
      saveReceipt: (receipt) =>
        add(receipt.id, { type: 'receipt', receipt, receive: receipt.status === 'received' }),
      addCustomer: (customer) => add(customer.id, { type: 'customer', customer }),
      changeCustomerApp: (id, change) => dispatch({ type: 'customer-app', id, change }),
      addBooking: (booking) => add(booking.id, { type: 'booking', booking }),
      addOrder: (order) => add(order.id, { type: 'order', order }),
      assignStaff: (bookingId, people) => dispatch({ type: 'assign', bookingId, people }),
      addContract: (contract) => add(contract.id, { type: 'contract', contract }),
      addStaff: (person) => add(person.id, { type: 'staff', person }),
      addTicket: (ticket) => add(ticket.id, { type: 'ticket', ticket }),
      changeTicket: (id, change) => dispatch({ type: 'ticket-change', id, change }),
      addInvoice: (invoice) => add(invoice.number, { type: 'invoice', invoice }),
      removeInvoice: (number) => dispatch({ type: 'remove-invoice', number }),
      saveProduct: (product, adjustments) =>
        add(product.id, { type: 'product', product, adjustments }),
      saveVendor: (vendor) => add(vendor.id, { type: 'vendor', vendor }),
      savePurchase: (order) => add(order.id, { type: 'purchase', order }),
      addBill: (bill) => dispatch({ type: 'bill', bill }),
      removeBill: (id) => dispatch({ type: 'remove-bill', id }),
      addStoreStock: (batch, product) =>
        add(batch.productId, { type: 'store-stock', batch, product }),
      saveRequest: (request, adjustments = []) =>
        add(request.id, { type: 'request', request, adjustments }),
      saveDiscount: (discount) => add(discount.id, { type: 'discount', discount }),
      changeCustomerStaff: (id, change) => add(id, { type: 'customer-staff', id, change }),
      setTeam: (team) => dispatch({ type: 'team', team }),
      setPermissions: (permissions) => dispatch({ type: 'permissions', permissions }),
      clear: () => dispatch({ type: 'clear' }),
    }),
    [baseline, changes, freshId, add],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider (the admin layout)');
  return value;
}

/** Stock lines with this session's packing and adjustments applied. */
export function useLiveStock(): StockLine[] {
  const { baseline, changes } = useSession();
  return useMemo(() => applyChanges(baseline.stock, changes), [baseline.stock, changes]);
}

/** Stock asked for by the stores and customers, waiting ones first, this session's included. */
export function useStockRequests(): StockRequest[] {
  const { baseline, changes } = useSession();
  return useMemo(
    () => mergeRequests(baseline.requests, changes.requests),
    [baseline.requests, changes.requests],
  );
}

/** The stored receipts with the ones recorded or received in this session, newest first. */
export function useLiveReceipts(base: GoodsReceipt[]): GoodsReceipt[] {
  const { changes } = useSession();
  return useMemo(() => mergeReceipts(base, Object.values(changes.receipts)), [base, changes]);
}

/** The orders placed with vendors, this session's included, newest first. */
export function useLivePurchases(base: PurchaseOrder[], receipts: GoodsReceipt[]): PurchaseOrder[] {
  const { changes } = useSession();
  return useMemo(
    () => mergePurchases(base, changes.purchases, receipts),
    [base, changes.purchases, receipts],
  );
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
 * so this month too), orders created (all placed today), and bookings made for today.
 */
export function useSessionCounts(): {
  customers: number;
  ordersToday: number;
  bookingsToday: number;
} {
  const { baseline, changes } = useSession();
  return useMemo(
    () => ({
      customers: changes.customers.length,
      ordersToday: changes.orders.length,
      bookingsToday: changes.bookings.filter((b) => b.date === baseline.today).length,
    }),
    [baseline.today, changes.customers, changes.orders, changes.bookings],
  );
}

/**
 * Today's bookings still waiting for staff: the stored ones and those made here, less the ones
 * given staff here. Earliest start first.
 */
export function useNeedStaff(
  stored: { id: string; startTime: string }[],
): { id: string; startTime: string }[] {
  const { baseline, changes } = useSession();
  return useMemo(
    () =>
      [...stored, ...changes.bookings.filter((b) => b.date === baseline.today)]
        .filter((b) => !changes.assignments[b.id])
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [stored, baseline.today, changes.bookings, changes.assignments],
  );
}

/** Delivery drivers, with the ones added here. */
export function useDrivers(): Driver[] {
  const { baseline, changes } = useSession();
  return useMemo(
    () => [
      ...baseline.drivers,
      ...changes.staff
        .filter((p) => p.role === DRIVER_ROLE)
        .map((p) => ({ id: p.id, name: p.name, phone: p.phone })),
    ],
    [baseline.drivers, changes.staff],
  );
}

/** Rail badges with the session applied (the server counts are the starting point). */
export function useLiveBadges(badges: NavBadges): NavBadges {
  const toPack = useToPack('all', badges.orders);
  const low = lowStockLines(useLiveStock()).length;
  // A booking made for today is open, with or without staff: it has not started.
  const { bookingsToday } = useSessionCounts();
  const { changes } = useSession();
  return {
    ...badges,
    bookings: badges.bookings + bookingsToday,
    orders: toPack,
    inventory: low,
    complaints: openTicketsAfter(badges.complaints, changes.tickets, changes.ticketChanges),
  };
}
