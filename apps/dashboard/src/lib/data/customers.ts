import 'server-only';
import { bookings } from '@/mocks/bookings';
import { customers } from '@/mocks/customers';
import { orders } from '@/mocks/orders';
import { sites } from '@/mocks/sites';
import type { Booking } from '@/types/booking';
import type {
  CustomerActivity,
  CustomerDetail,
  CustomerList,
  CustomerListQuery,
  CustomerRow,
  CustomerTab,
} from '@/types/customer';
import type { Order } from '@/types/order';
import { formatDate, formatINR } from '@/lib/format';
import { paginate, pageSlice } from '@/lib/list';
import { BOOKING_SERVICE_LABELS } from './bookings';
import { customerKind } from './contracts';
import { NOW_TIME, addMinutes, formatWhen, invoiceNumber, orderTotal } from './orders';
import { recordRevenue } from './recordRevenue';
import { TODAY } from './today';

/*
 * Customers (14). Every figure comes from the orders and bookings records:
 *   orders      = the customer's orders in the orders data (the Orders list counts the same)
 *   spent       = recordRevenue over their orders and bookings: order totals plus booking
 *                 amounts of every status, dated up to today (the revenue builder's rule, so
 *                 Spent summed over all customers equals the builder's record-based revenue)
 *   outstanding = totals of their orders with payment pending or overdue
 *   overdue     = at least one order with payment overdue
 * kind        = customerKind(): Contract while the customer has a contract in force (Active or
 *               Renewing), otherwise Retail (see contracts.ts).
 */

export const CUSTOMER_TABS: readonly CustomerTab[] = ['all', 'contract', 'retail', 'overdue'];
export const CUSTOMER_TAB_LABELS: Record<CustomerTab, string> = {
  all: 'All',
  contract: 'Contract',
  retail: 'Retail',
  overdue: 'Overdue',
};

function groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const row of rows) map.set(key(row), [...(map.get(key(row)) ?? []), row]);
  return map;
}
const ordersByCustomer = groupBy(orders, (o) => o.customerId);
const bookingsByCustomer = groupBy(bookings, (b) => b.customerId);
const sitesByCustomer = groupBy(sites, (s) => s.customerId);

const rows: CustomerRow[] = customers.map((c) => {
  const own = ordersByCustomer.get(c.id) ?? [];
  return {
    id: c.id,
    name: c.name,
    area: c.area,
    kind: customerKind(c.id),
    orders: own.length,
    spent: recordRevenue({ orders: own, bookings: bookingsByCustomer.get(c.id) }).total,
    outstanding: own
      .filter((o) => o.payment === 'pending' || o.payment === 'overdue')
      .reduce((sum, o) => sum + orderTotal(o), 0),
    overdue: own.some((o) => o.payment === 'overdue'),
  };
});
// Biggest customers first; ties by name.
const sorted = [...rows].sort((a, b) => b.spent - a.spent || a.name.localeCompare(b.name));

const IN_TAB: Record<CustomerTab, (r: CustomerRow) => boolean> = {
  all: () => true,
  contract: (r) => r.kind === 'contract',
  retail: (r) => r.kind === 'retail',
  overdue: (r) => r.overdue,
};

/** Customer name and area, case-insensitive. */
function matches(row: CustomerRow, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return [row.name, row.area].some((text) => text.toLowerCase().includes(needle));
}

const BOOKING_EVENT: Record<Booking['status'], string> = {
  new: 'needs staff',
  assigned: 'staff assigned',
  'in-progress': 'in progress',
  completed: 'completed',
};

/** Latest orders, invoices and bookings up to now (14:10 today), newest first. */
function activity(customerId: string, limit = 3): CustomerActivity[] {
  type Event = CustomerActivity & { at: string };
  const events: Event[] = [];
  const now = `${TODAY} ${NOW_TIME}`;
  for (const o of ordersByCustomer.get(customerId) ?? ([] as Order[])) {
    events.push({
      id: `order-${o.id}`,
      subject: `Order #${o.id}`,
      text: `placed · ${formatINR(orderTotal(o))}`,
      when: formatWhen(o.date, o.time),
      href: `/orders/${o.id}`,
      at: `${o.date} ${o.time}`,
    });
    // The invoice goes out a minute after the order (as on the order timeline).
    const sent = addMinutes(o.date, o.time, 1);
    events.push({
      id: `invoice-${o.id}`,
      subject: `Invoice ${invoiceNumber(o.id)}`,
      text:
        o.payment === 'paid'
          ? 'paid'
          : o.payment === 'overdue'
            ? 'overdue'
            : 'sent, payment pending',
      when: formatWhen(sent.date, sent.time),
      at: `${sent.date} ${sent.time}`,
    });
  }
  for (const b of bookingsByCustomer.get(customerId) ?? []) {
    const time = b.status === 'completed' && b.doneAt ? b.doneAt : b.startTime;
    events.push({
      id: `booking-${b.id}`,
      subject: `Booking #BK-${b.id.replace('bkg-', '')}`,
      text: `${BOOKING_EVENT[b.status]} · ${BOOKING_SERVICE_LABELS[b.service]}`,
      when: formatWhen(b.date, time),
      at: `${b.date} ${time}`,
    });
  }
  return events
    .filter((e) => e.at <= now)
    .sort((a, b) => b.at.localeCompare(a.at) || a.id.localeCompare(b.id))
    .slice(0, limit)
    .map((e) => ({ id: e.id, subject: e.subject, text: e.text, when: e.when, href: e.href }));
}

function detail(row: CustomerRow): CustomerDetail {
  const c = customers.find((x) => x.id === row.id)!;
  return {
    ...row,
    since: formatDate(c.joinedOn, 'monthYear'),
    sites: (sitesByCustomer.get(row.id) ?? []).map((s) => ({
      ...s,
      serviceLabel: BOOKING_SERVICE_LABELS[s.service],
    })),
    activity: activity(row.id),
  };
}

export async function getCustomers(query: CustomerListQuery): Promise<CustomerList> {
  const matching = sorted.filter((r) => matches(r, query.q));
  const counts = Object.fromEntries(
    CUSTOMER_TABS.map((tab) => [tab, matching.filter(IN_TAB[tab]).length]),
  ) as Record<CustomerTab, number>;
  const inTab = matching.filter(IN_TAB[query.tab]);
  // With ?c= and no ?page=, open the page that holds the selected customer.
  const at = query.selected ? inTab.findIndex((r) => r.id === query.selected) : -1;
  const page = !query.pageGiven && at >= 0 ? Math.floor(at / query.pageSize) + 1 : query.page;
  const info = paginate(inTab.length, page, query.pageSize);
  const pageRows = pageSlice(inTab, info);
  const chosen = pageRows.find((r) => r.id === query.selected) ?? pageRows[0];
  return {
    rows: pageRows,
    info,
    counts,
    total: rows.length,
    selected: chosen ? detail(chosen) : null,
  };
}

/** One customer with sites and recent activity, or null. */
export async function getCustomer(id: string): Promise<CustomerDetail | null> {
  const row = rows.find((r) => r.id === id);
  return row ? detail(row) : null;
}

/** Display name of a site: the customer's name (the site label is shown with it where needed). */
export function siteCustomerName(siteId: string): string | null {
  const site = sites.find((s) => s.id === siteId);
  return site ? (customers.find((c) => c.id === site.customerId)?.name ?? null) : null;
}

/**
 * Totals per tab over all customers, and how many joined this calendar month up to today (the
 * Customers panel shows them as "Customer since" this month).
 */
export async function getCustomerSummary(): Promise<{
  total: number;
  counts: Record<CustomerTab, number>;
  newThisMonth: number;
}> {
  const counts = Object.fromEntries(
    CUSTOMER_TABS.map((tab) => [tab, rows.filter(IN_TAB[tab]).length]),
  ) as Record<CustomerTab, number>;
  const month = TODAY.slice(0, 7);
  const newThisMonth = customers.filter(
    (c) => c.joinedOn.startsWith(month) && c.joinedOn <= TODAY,
  ).length;
  return { total: rows.length, counts, newThisMonth };
}
