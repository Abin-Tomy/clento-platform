import type { StockLine, StockLocation } from './inventory';
import type { DeliverySlot, Driver } from './order';
import type { StockRequest } from './request';

/**
 * What the in-memory session needs to recompute figures after packing an order or adjusting
 * stock (getSessionBaseline in src/lib/data/session.ts).
 */
export interface SessionBaseline {
  stock: StockLine[];
  /** Orders to pack: the rail badge and the Orders figure. */
  toPack: number;
  toPackIds: number[];
  /** Today's to-pack orders (Overview). */
  toPackTodayIds: number[];
  /** Stock locations, so a product saved here can place its units. */
  locations: StockLocation[];
  drivers: Driver[];
  slots: DeliverySlot[];
  /** Stock asked for by the stores and by customers. */
  requests: StockRequest[];
  /** How a step done in this session is timed: the mock clock, e.g. "Today, 2:10 pm". */
  packedAt: string;
  /** The mock date and clock: ISO date and HH:MM. Records created in this session take them. */
  today: string;
  now: string;
}
