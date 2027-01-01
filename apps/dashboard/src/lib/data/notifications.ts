import 'server-only';
import { bookings } from '@/mocks/bookings';
import { complaints } from '@/mocks/complaints';
import { customers } from '@/mocks/customers';
import { orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import type { AppNotification } from '@/types/notification';
import type { StockRequest } from '@/types/request';
import { formatINR } from '@/lib/format';
import { bookingHref } from './bookingRules';
import { PRIORITY_LABELS, minutesOf } from './complaintRules';
import { NOW_TIME, orderTotal } from './orders';
import { requestSourceHref } from './requestRules';
import { getStockRequests } from './requests';
import { TODAY } from './today';

/*
 * The bell's drawer (19), built from the same records as the screens:
 *   booking    today's bookings with no staff (the Needs staff list and the Bookings New column),
 *              timed when the booking came in
 *   order      the newest order placed up to now
 *   stock      every product below its reorder level (the Inventory badge), timed at the last
 *              order that took stock from it
 *   complaint  the newest open ticket
 *   stock      every stock request from a store or a customer that waits for an answer
 * Times are relative to the fixed clock (4 Dec 2026, 14:10). Anything from today is unread.
 */

const NOW = minutesOf(TODAY, NOW_TIME);
const customerName = new Map(customers.map((c) => [c.id, c.name]));

function ago(date: string, time: string): string {
  const minutes = NOW - minutesOf(date, time);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (date === TODAY) return `${Math.floor(minutes / 60)} h ago`;
  const days = Math.round((minutesOf(TODAY, '00:00') - minutesOf(date, '00:00')) / 1440);
  return days === 1 ? 'Yesterday' : `${days} days ago`;
}

const split = (iso: string) => ({ date: iso.slice(0, 10), time: iso.slice(11, 16) });

interface Timed extends AppNotification {
  at: number;
}

const pastOrders = orders
  .filter((o) => o.date < TODAY || (o.date === TODAY && o.time <= NOW_TIME))
  .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

function build(requests: StockRequest[]): AppNotification[] {
  const list: Timed[] = [];

  for (const b of bookings) {
    if (b.status !== 'new' || b.date !== TODAY) continue;
    // createdAt is set on every unassigned booking; fall back to the start time.
    const { date, time } = b.createdAt ? split(b.createdAt) : { date: b.date, time: b.startTime };
    const ref = `BK-${b.id.replace('bkg-', '')}`;
    list.push({
      id: `booking-${b.id}`,
      kind: 'booking',
      title: `Booking #${ref} has no staff`,
      ago: ago(date, time),
      context: customerName.get(b.customerId) ?? 'Unknown customer',
      href: bookingHref(b.id, 'today'),
      unread: date === TODAY,
      at: minutesOf(date, time),
    });
  }

  const newest = pastOrders[0];
  if (newest) {
    list.push({
      id: `order-${newest.id}`,
      kind: 'order',
      title: `New order #${newest.id} · ${formatINR(orderTotal(newest))}`,
      ago: ago(newest.date, newest.time),
      context: customerName.get(newest.customerId) ?? 'Unknown customer',
      href: `/orders/${newest.id}`,
      unread: newest.date === TODAY,
      at: minutesOf(newest.date, newest.time),
    });
  }

  for (const p of products) {
    if (p.stock >= p.reorderLevel) continue;
    const last = pastOrders.find((o) => o.items.some((i) => i.productId === p.id));
    const when = last ?? { date: TODAY, time: NOW_TIME };
    list.push({
      id: `stock-${p.id}`,
      kind: 'stock',
      title: `${p.name} is low on stock`,
      ago: ago(when.date, when.time),
      context: `${p.stock} left`,
      href: '/inventory',
      unread: when.date === TODAY,
      at: minutesOf(when.date, when.time),
    });
  }

  const open = complaints
    .filter((t) => t.status === 'open')
    .sort((a, b) =>
      (b.createdDate + b.createdTime).localeCompare(a.createdDate + a.createdTime),
    )[0];
  if (open) {
    list.push({
      id: `complaint-${open.id}`,
      kind: 'complaint',
      title: `New complaint #${open.id}`,
      ago: ago(open.createdDate, open.createdTime),
      context: PRIORITY_LABELS[open.priority],
      href: `/complaints?c=${open.id}`,
      unread: open.createdDate === TODAY,
      at: minutesOf(open.createdDate, open.createdTime),
    });
  }

  for (const r of requests) {
    if (r.status !== 'waiting') continue;
    const { date, time } = split(r.at);
    list.push({
      id: `request-${r.id}`,
      kind: 'stock',
      title: `Stock request ${r.id} is waiting`,
      ago: ago(date, time),
      context: r.sourceName,
      href: requestSourceHref(r),
      ...(r.from === 'customer' ? { area: 'customer-sales' as const } : {}),
      unread: date === TODAY,
      at: minutesOf(date, time),
    });
  }

  return list
    .sort((a, b) => b.at - a.at || a.id.localeCompare(b.id))
    .map((n): AppNotification => {
      const { at, ...rest } = n;
      void at;
      return rest;
    });
}

const notifications = getStockRequests().then(build);

/** Newest first. */
export async function getNotifications(): Promise<AppNotification[]> {
  return notifications;
}
