import 'server-only';
import { bookings } from '@/mocks/bookings';
import { customers } from '@/mocks/customers';
import { orders } from '@/mocks/orders';
import { sites } from '@/mocks/sites';
import type { Booking } from '@/types/booking';
import type {
  CustomerActivity,
  CustomerChoice,
  CustomerDetail,
  CustomerRow,
  CustomerTab,
} from '@/types/customer';
import type { CustomerPageData, SuggestProduct } from '@/types/customerApp';
import type { Order } from '@/types/order';
import { formatDate, formatINR } from '@/lib/format';
import { BOOKING_SERVICE_LABELS } from './bookings';
import { CUSTOMER_TABS, CUSTOMER_TAB_LABELS, bySpent, customerCounts } from './customerRules';
import { getComplaints } from './complaints';
import { customerKind, getContracts } from './contracts';
import { getOperations, getProfile, lowMaterials, suggestable } from './customerApp';
import { invoiceNumber } from './invoiceRules';
import { NOW_TIME, addMinutes, formatWhen, orderTotal } from './orders';
import { recordRevenue } from './recordRevenue';
import { TODAY, shiftDays } from './today';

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

export { CUSTOMER_TABS, CUSTOMER_TAB_LABELS };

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
    industry: getProfile(c.id).industry,
    lowMaterials: lowMaterials(c.id),
    phone: c.phone ?? null,
  };
});
const sorted = [...rows].sort(bySpent);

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

function detail(row: CustomerRow, events?: number): CustomerDetail {
  const c = customers.find((x) => x.id === row.id)!;
  return {
    ...row,
    since: formatDate(c.joinedOn, 'monthYear'),
    profile: getProfile(c.id),
    sites: (sitesByCustomer.get(row.id) ?? []).map((s) => ({
      ...s,
      serviceLabel: BOOKING_SERVICE_LABELS[s.service],
    })),
    activity: activity(row.id, events),
  };
}

/** Events on a customer's own page. */
const PAGE_EVENTS = 8;

/** Everything one customer's page shows, or null. */
export async function getCustomerPage(id: string): Promise<CustomerPageData | null> {
  const row = rows.find((r) => r.id === id);
  const customer = customers.find((c) => c.id === id);
  if (!row || !customer) return null;
  const [contracts, { tickets }] = await Promise.all([getContracts(), getComplaints()]);
  const bought: Record<string, number> = {};
  for (const o of ordersByCustomer.get(id) ?? []) {
    if (o.date <= shiftDays(TODAY, -30)) continue;
    for (const item of o.items)
      bought[item.productId] = (bought[item.productId] ?? 0) + item.quantity;
  }
  return {
    customer: detail(row, PAGE_EVENTS),
    email: customer.email ?? null,
    phone: customer.phone ?? null,
    address: customer.address ?? null,
    joinedOn: customer.joinedOn,
    profile: getProfile(id),
    operations: getOperations(id),
    contracts: contracts.filter((c) => c.customerId === id),
    tickets: tickets.filter((t) => t.customerId === id),
    bought,
  };
}

/** Products on sale, for the suggestions. */
export async function getSuggestProducts(): Promise<SuggestProduct[]> {
  return suggestable;
}

export async function getCustomerIds(): Promise<string[]> {
  return customers.map((c) => c.id);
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
  const counts = customerCounts(rows);
  const month = TODAY.slice(0, 7);
  const newThisMonth = customers.filter(
    (c) => c.joinedOn.startsWith(month) && c.joinedOn <= TODAY,
  ).length;
  return { total: rows.length, counts, newThisMonth };
}

/**
 * Everything the Customers page filters in the browser: every customer with sites and recent
 * activity, biggest first. Customers added in this session are merged in there.
 */
export async function getCustomersData(): Promise<{
  customers: CustomerDetail[];
  /** "Dec 2026": Customer since, for customers added today. */
  sinceToday: string;
}> {
  return { customers: sorted.map(detail), sinceToday: formatDate(TODAY, 'monthYear') };
}

/**
 * What the Add customer form and the customer pickers need: localities, and every customer
 * with contact details and sites.
 */
export async function getCustomerChoices(): Promise<CustomerChoice[]> {
  return customers.map((c) => ({
    id: c.id,
    name: c.name,
    area: c.area,
    address: c.address ?? null,
    sites: (sitesByCustomer.get(c.id) ?? []).map((s) => ({
      id: s.id,
      label: s.label,
      address: s.address,
      service: s.service,
      staff: s.staff,
    })),
  }));
}

/** Hyderabad localities the customers are in, A to Z. */
export async function getCustomerAreas(): Promise<string[]> {
  return [...new Set(customers.map((c) => c.area))].sort((a, b) => a.localeCompare(b));
}
