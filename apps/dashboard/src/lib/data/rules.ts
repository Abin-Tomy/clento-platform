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
import type { NewBooking } from '@/types/booking';
import type { NewCustomer } from '@/types/customer';
import type { NewOrder, PackedOrder } from '@/types/order';
import type { GoodsReceipt } from '@/types/receipt';

export const LOCATION_IDS: readonly LocationId[] = ['main', 'hitec'];

export const ADJUST_REASONS: Record<AdjustReason, string> = {
  received: 'Received from vendor',
  damaged: 'Damaged',
  count: 'Count correction',
  returned: 'Returned',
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
  /** Bookings made here, oldest first. They start in New: no staff yet. */
  bookings: NewBooking[];
  /** Orders created here, oldest first. They start to pack and reserve their units. */
  orders: NewOrder[];
}

export const NO_CHANGES: SessionChanges = {
  packed: {},
  adjustments: [],
  receipts: {},
  customers: [],
  bookings: [],
  orders: [],
};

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
export function applyChanges(lines: StockLine[], changes: SessionChanges): StockLine[] {
  const packed = Object.values(changes.packed);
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
