/*
 * Stock and order rules shared by the server data layer and the in-memory session (packing an
 * order, adjusting stock). Pure functions over plain records: no mock imports and no
 * 'server-only', so client components apply exactly the same rules to their session changes.
 *
 *   committed = units reserved by orders still to pack (they sit in the main warehouse)
 *   available = on hand - committed
 *   low stock = total available below the reorder level
 *   out of stock = nothing available anywhere
 */
import type {
  AdjustReason,
  LocationId,
  LocationStock,
  StockAdjustment,
  StockLine,
} from '@/types/inventory';
import type { AssignedPerson, NewBooking } from '@/types/booking';
import type { Complaint, TicketChange } from '@/types/complaint';
import type { ContractRow } from '@/types/contract';
import type { NewCustomer } from '@/types/customer';
import type { CustomerAppChange } from '@/types/customerApp';
import type { Invoice } from '@/types/finance';
import type { NewOrder, PackedOrder } from '@/types/order';
import type { SavedProduct } from '@/types/product';
import type { GoodsReceipt } from '@/types/receipt';
import type { Discount } from '@/types/discount';
import type { CustomerStaffChange, StaffDetail } from '@/types/staff';
import type { StockRequest } from '@/types/request';
import type { StoreBatch, StoreProduct } from '@/types/store';
import type { RolePermissions, TeamMember } from '@/types/team';
import type { PurchaseOrder, Vendor, VendorBill } from '@/types/vendor';

export const LOCATION_IDS: readonly LocationId[] = ['main', 'hitec'];

export const ADJUST_REASONS: Record<AdjustReason, string> = {
  received: 'Received from vendor',
  damaged: 'Damaged',
  count: 'Count correction',
  returned: 'Returned',
  store: 'Sent to a store',
};

/** What changed in this browser session. Lost on reload: nothing is persisted yet. */
export interface SessionChanges {
  /** Orders packed here, by order id. */
  packed: Record<number, PackedOrder>;
  /** Stock adjustments in the order they were saved. */
  adjustments: StockAdjustment[];
  /** Goods receipts recorded or changed here, by id. Receiving one also adds adjustments. */
  receipts: Record<string, GoodsReceipt>;
  /** Customers added here, oldest first. */
  customers: NewCustomer[];
  /** What was changed on a customer's page here, by customer id. */
  customerApp: Record<string, CustomerAppChange>;
  /** Bookings made here, oldest first. They start in New: no staff yet. */
  bookings: NewBooking[];
  /** Orders created here, oldest first. They start to pack and reserve their units. */
  orders: NewOrder[];
  /** People put on bookings here (Assign staff), by booking id. */
  assignments: Record<string, AssignedPerson[]>;
  /** Contracts created here, oldest first. */
  contracts: ContractRow[];
  /** People added here, oldest first. */
  staff: StaffDetail[];
  /** Tickets raised here, oldest first. */
  tickets: Complaint[];
  /** Replies, notes, assignees and statuses changed here, by ticket id. */
  ticketChanges: Record<string, TicketChange>;
  /** Draft invoices written here, oldest first. */
  invoices: Invoice[];
  /** Products added or edited here, by id. */
  products: Record<string, SavedProduct>;
  /** Vendors added or edited here, by id. */
  vendors: Record<string, Vendor>;
  /** Orders placed with vendors, or changed here, by id. */
  purchases: Record<string, PurchaseOrder>;
  /** Vendors' bills added here, oldest first. */
  bills: VendorBill[];
  /** Batches scanned into a store here, oldest first. */
  storeBatches: StoreBatch[];
  /** Products a store added itself here. */
  storeProducts: StoreProduct[];
  /** Stock requests made or answered here, by id. Sending one to a store also adds adjustments. */
  requests: Record<string, StockRequest>;
  /** Discounts added or changed here, by id. */
  discounts: Record<string, Discount>;
  /** Enrolments and invitations of customers' staff changed here, by id. */
  customerStaff: Record<string, CustomerStaffChange>;
  /** The team after changes in Settings; null while there are none. Mock mode only. */
  team: TeamMember[] | null;
  /** Role permissions saved in Settings; null while there are none. Mock mode only. */
  permissions: RolePermissions | null;
}

export const NO_CHANGES: SessionChanges = {
  packed: {},
  adjustments: [],
  receipts: {},
  customers: [],
  customerApp: {},
  bookings: [],
  orders: [],
  assignments: {},
  contracts: [],
  staff: [],
  tickets: [],
  ticketChanges: {},
  invoices: [],
  products: {},
  vendors: {},
  purchases: {},
  bills: [],
  storeBatches: [],
  storeProducts: [],
  requests: {},
  discounts: {},
  customerStaff: {},
  team: null,
  permissions: null,
};

/**
 * The stock lines with products saved here: an edited product's name, SKU, reorder level and so
 * on, and a line with no units for each new one. Its units arrive as adjustments, like any other
 * change to stock.
 */
function withSavedProducts(
  lines: StockLine[],
  products: Record<string, SavedProduct>,
): StockLine[] {
  const saved = Object.values(products);
  if (saved.length === 0) return lines;
  const facts = (p: SavedProduct) => ({
    name: p.name,
    sku: p.sku,
    vendor: p.vendor,
    status: p.status,
    reorderLevel: p.reorderLevel,
    cost: p.cost ?? 0,
  });
  const known = new Set(lines.map((l) => l.productId));
  return [
    ...lines.map((l) => (products[l.productId] ? { ...l, ...facts(products[l.productId]) } : l)),
    ...saved
      .filter((p) => !known.has(p.id))
      .map((p) => ({
        productId: p.id,
        unit: 'Unit',
        ...facts(p),
        stockedAt: ['main' as const],
        stock: { main: { onHand: 0, committed: 0 }, hitec: { onHand: 0, committed: 0 } },
      })),
  ];
}

export const available = (s: LocationStock) => s.onHand - s.committed;

export interface StockTotals {
  onHand: number;
  committed: number;
  available: number;
}

/** One product's figures at one location, or summed over every location. */
export function stockAt(line: StockLine, location: LocationId | 'all'): StockTotals {
  const ids = location === 'all' ? LOCATION_IDS : [location];
  const onHand = ids.reduce((sum, id) => sum + line.stock[id].onHand, 0);
  const committed = ids.reduce((sum, id) => sum + line.stock[id].committed, 0);
  return { onHand, committed, available: onHand - committed };
}

export const isLow = (line: StockLine) => stockAt(line, 'all').available < line.reorderLevel;
export const isOut = (line: StockLine) => stockAt(line, 'all').available <= 0;

/** Low stock lines, most urgent first (available against reorder level). */
export function lowStockLines(lines: StockLine[]): StockLine[] {
  const ratio = (l: StockLine) => stockAt(l, 'all').available / l.reorderLevel;
  return lines.filter(isLow).sort((a, b) => ratio(a) - ratio(b));
}

/**
 * The baseline with this session's changes applied. An order created here reserves its units:
 * committed rises in the main warehouse, so available drops. Packing an order takes its units
 * off the shelf: on hand and committed both drop in the main warehouse, so available is unchanged.
 * An adjustment changes on-hand units at its location; units added at a location that did not
 * stock the product make it stocked there.
 */
export function applyChanges(stored: StockLine[], changes: SessionChanges): StockLine[] {
  const packed = Object.values(changes.packed);
  const lines = withSavedProducts(stored, changes.products);
  if (packed.length === 0 && changes.adjustments.length === 0 && changes.orders.length === 0)
    return lines;
  const byId = new Map(
    lines.map((l) => [
      l.productId,
      { ...l, stock: { main: { ...l.stock.main }, hitec: { ...l.stock.hitec } } },
    ]),
  );
  for (const order of changes.orders)
    for (const item of order.items) {
      const main = byId.get(item.productId)?.stock.main;
      if (main) main.committed += item.quantity;
    }
  for (const order of packed)
    for (const item of order.items) {
      const main = byId.get(item.productId)?.stock.main;
      if (!main) continue;
      const units = Math.min(item.quantity, main.committed);
      main.committed -= units;
      main.onHand -= units;
    }
  for (const a of changes.adjustments) {
    const line = byId.get(a.productId);
    if (!line) continue;
    line.stock[a.location].onHand += a.change;
    if (a.change > 0 && !line.stockedAt.includes(a.location))
      line.stockedAt = LOCATION_IDS.filter(
        (id) => id === a.location || line.stockedAt.includes(id),
      );
  }
  return [...byId.values()];
}

/**
 * To-pack count after this session: orders created here are to pack (all placed today), and
 * only orders that were to pack count down when packed.
 */
export function toPackAfter(base: number, toPackIds: number[], changes: SessionChanges): number {
  return base + changes.orders.length - toPackIds.filter((id) => changes.packed[id]).length;
}

/** Stock value at cost over every location (on-hand units). */
export const stockValue = (lines: StockLine[]) =>
  lines.reduce((sum, l) => sum + stockAt(l, 'all').onHand * l.cost, 0);

/** "+200" or "-5": a signed whole number from text, or null if it is not one. */
export function parseChange(text: string): number | null {
  const t = text.trim().replace(/\s+/g, '');
  if (!/^[+-]?\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isSafeInteger(n) ? n : null;
}
