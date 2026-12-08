import 'server-only';
import type { Booking } from '@/types/booking';
import type { Order } from '@/types/order';
import { orderTotal } from './orders';
import { TODAY } from './today';

export interface RecordRevenue {
  bookingsRevenue: number;
  ordersRevenue: number;
  total: number;
}

/**
 * The one per-record revenue rule. The revenue builder (a day's records) and Customers (a
 * customer's records) both add up revenue through this, so the sum of Spent over all customers
 * equals the builder's record-based revenue over the same days.
 *
 *   an order counts its total (price times quantity of its lines)
 *   a booking counts its amount, whatever its status (new, assigned, in progress or completed)
 *   only records dated today or earlier count: tomorrow's bookings are not revenue yet
 */
export function recordRevenue(records: {
  orders?: readonly Order[];
  bookings?: readonly Booking[];
}): RecordRevenue {
  const ordersRevenue = (records.orders ?? [])
    .filter((o) => o.date <= TODAY)
    .reduce((sum, o) => sum + orderTotal(o), 0);
  const bookingsRevenue = (records.bookings ?? [])
    .filter((b) => b.date <= TODAY)
    .reduce((sum, b) => sum + b.amount, 0);
  return { bookingsRevenue, ordersRevenue, total: bookingsRevenue + ordersRevenue };
}
