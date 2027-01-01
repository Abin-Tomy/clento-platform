import type { ProductStatus } from './product';

/** Stock locations (11-inventory). */
export type LocationId = 'main' | 'hitec';

export interface StockLocation {
  id: LocationId;
  /** Full name, e.g. "Hyderabad main warehouse" (product edit Inventory table). */
  name: string;
  /** Tab label, e.g. "Main warehouse". */
  short: string;
}

/** One product's units at one location. available = onHand - committed. */
export interface LocationStock {
  onHand: number;
  /** Units reserved by orders still to pack. They sit in the main warehouse. */
  committed: number;
}

/** One product's stock everywhere, plus what the inventory figures need. */
export interface StockLine {
  productId: string;
  name: string;
  sku: string;
  vendor: string;
  /** Selling unit, e.g. "Can". */
  unit: string;
  status: ProductStatus;
  /** Below this total available count, the product is low on stock. */
  reorderLevel: number;
  /** Rupees per unit at cost, for the stock value. */
  cost: number;
  /** Ids of the locations that stock it (the main warehouse always does). */
  stockedAt: LocationId[];
  stock: Record<LocationId, LocationStock>;
}

/** store: sent to one of Clento's stores, from a stock request. */
export type AdjustReason = 'received' | 'damaged' | 'count' | 'returned' | 'store';

/** A saved stock adjustment, kept in memory for the session. */
export interface StockAdjustment {
  productId: string;
  location: LocationId;
  /** Signed units added to on-hand stock. Never zero. */
  change: number;
  reason: AdjustReason;
}

/** Inventory tabs: all locations, one location, or products below their reorder level. */
export type InventoryTab = 'all' | LocationId | 'low-stock';
