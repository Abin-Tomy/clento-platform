import 'server-only';
import type { NavBadges } from '@/types/nav';
import { getBookingSummary } from './bookings';
import { getOrderSummary } from './orders';
import { getProductSummary } from './products';

/**
 * Rail badge counts, taken from the same summaries the pages show, so a badge always matches
 * its page: bookings = today's open bookings (new + assigned + in progress), orders = orders to
 * pack, inventory = products below their reorder level.
 */
export async function getNavBadges(): Promise<NavBadges> {
  const [bookings, orders, products] = await Promise.all([
    getBookingSummary(),
    getOrderSummary(),
    getProductSummary(),
  ]);
  return { bookings: bookings.open, orders: orders.toPack, inventory: products.lowStock };
}
