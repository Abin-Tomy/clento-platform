import 'server-only';
import { customers } from '@/mocks/customers';
import { orderBaselines, orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import { paginate, pageSlice } from '@/lib/list';
import type {
  DeliverySlot,
  Driver,
  Order,
  OrderDetail,
  OrderLine,
  OrderStatus,
  OrderFilter,
  OrderList,
  OrderListQuery,
  OrderRange,
  OrderRow,
  OrderSort,
  OrderSummary,
  OrderTab,
  OrderTabCounts,
  PaymentStatus,
} from '@/types/order';
import { TODAY } from './today';

/*
 * Orders page data. Everything is derived from the order records, so the tabs, the figures
 * above the list and the rail badge always agree.
 */

export const ORDER_TABS: readonly OrderTab[] = [
  'all',
  'to-pack',
  'out-for-delivery',
  'delivered',
  'unpaid',
  'returns',
];

export const ORDER_TAB_LABELS: Record<OrderTab, string> = {
  all: 'All',
  'to-pack': 'To pack',
  'out-for-delivery': 'Out for delivery',
  delivered: 'Delivered',
  unpaid: 'Unpaid',
  returns: 'Returns',
};

export const ORDER_RANGES: readonly OrderRange[] = ['today', '7d', '30d'];
export const ORDER_SORTS: readonly OrderSort[] = ['newest', 'oldest', 'total-desc', 'total-asc'];
export const PAYMENT_STATUSES: readonly PaymentStatus[] = ['paid', 'pending', 'overdue'];

/** Range length in days, today included. */
const RANGE_DAYS: Record<OrderRange, number> = { today: 1, '7d': 7, '30d': 30 };

/** Which orders each tab shows. Packed orders appear under All only (07 has no Packed tab). */
const IN_TAB: Record<OrderTab, (o: OrderRow) => boolean> = {
  all: () => true,
  'to-pack': (o) => o.status === 'to-pack',
  'out-for-delivery': (o) => o.status === 'dispatched',
  delivered: (o) => o.status === 'delivered',
  unpaid: (o) => o.payment !== 'paid',
  returns: (o) => o.status === 'returned',
};

const productById = new Map(products.map((p) => [p.id, p]));
const customerById = new Map(customers.map((c) => [c.id, c]));

/** Rupees: the sum of the order's lines at current product prices. */
export function orderTotal(order: Order): number {
  return order.items.reduce(
    (sum, item) => sum + (productById.get(item.productId)?.price ?? 0) * item.quantity,
    0,
  );
}

/** Whole days from an ISO date to TODAY, from the date text (no clock, no time zone). */
function daysBefore(iso: string): number {
  const day = (d: string) => {
    const [y, m, dd] = d.split('-').map(Number);
    return Date.UTC(y, m - 1, dd) / 86_400_000;
  };
  return day(TODAY) - day(iso);
}

interface IndexedRow {
  row: OrderRow;
  /** Lower-case text the search matches: order number, customer, product names and SKUs. */
  haystack: string;
  onTime: boolean | undefined;
}

const indexed: IndexedRow[] = orders.map((o) => {
  const customer = customerById.get(o.customerId);
  const lines = o.items.map((i) => productById.get(i.productId));
  return {
    row: {
      id: o.id,
      ref: `#${o.id}`,
      date: o.date,
      time: o.time,
      daysAgo: daysBefore(o.date),
      customerName: customer?.name ?? 'Unknown customer',
      area: customer?.area ?? '',
      itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
      payment: o.payment,
      status: o.status,
      total: orderTotal(o),
    },
    haystack: [
      `#${o.id}`,
      customer?.name ?? '',
      ...lines.flatMap((p) => (p ? [p.name, p.sku] : [])),
    ]
      .join('\n')
      .toLowerCase(),
    onTime: o.onTime,
  };
});

const SORTS: Record<OrderSort, (a: OrderRow, b: OrderRow) => number> = {
  newest: (a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time) || b.id - a.id,
  oldest: (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.id - b.id,
  'total-desc': (a, b) => b.total - a.total || b.id - a.id,
  'total-asc': (a, b) => a.total - b.total || b.id - a.id,
};

/** Rows for the filter (range, payment, area, search). The tab is not applied. */
function filtered({ range, payment, area, q }: OrderFilter): OrderRow[] {
  const needle = q.toLowerCase();
  return indexed
    .filter(
      ({ row, haystack }) =>
        row.daysAgo >= 0 &&
        row.daysAgo < RANGE_DAYS[range] &&
        (payment === null || row.payment === payment) &&
        (area === null || row.area === area) &&
        (needle === '' || haystack.includes(needle)),
    )
    .map(({ row }) => row);
}

/** One page of matching orders plus per-tab counts. */
export async function getOrderList(query: OrderListQuery): Promise<OrderList> {
  const rows = filtered(query);
  const counts = Object.fromEntries(
    ORDER_TABS.map((tab) => [tab, rows.filter(IN_TAB[tab]).length]),
  ) as OrderTabCounts;
  const inTab = rows.filter(IN_TAB[query.tab]).sort(SORTS[query.sort]);
  const info = paginate(inTab.length, query.page, query.pageSize);
  const toPackIds = rows.filter(IN_TAB['to-pack']).map((r) => r.id);
  return { rows: pageSlice(inTab, info), info, counts, toPackIds };
}

/** Customer localities that have orders, A to Z, for the Delivery area filter. */
export async function getOrderAreas(): Promise<string[]> {
  return [...new Set(indexed.map(({ row }) => row.area).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
}

const yesterdayCount = (): number => indexed.filter(({ row }) => row.daysAgo === 1).length;

/**
 * The figures above the list. They ignore the list's filters.
 * toPack (the rail badge): orders with status to-pack, whatever their date.
 */
export async function getOrderSummary(): Promise<OrderSummary> {
  const today = indexed.filter(({ row }) => row.daysAgo === 0);
  const window = indexed.filter(({ row }) => row.daysAgo >= 0 && row.daysAgo < 30);
  const delivered = window.filter(({ onTime }) => onTime !== undefined);
  const toPack = indexed.filter(({ row }) => row.status === 'to-pack').length;
  const avgOrderValue = Math.round(
    window.reduce((sum, { row }) => sum + row.total, 0) / Math.max(1, window.length),
  );
  const onTimeRate =
    delivered.filter(({ onTime }) => onTime).length / Math.max(1, delivered.length);
  const { toPackSameTimeYesterday, avgOrderValuePrevious30Days, onTimeRatePrevious30Days } =
    orderBaselines;

  return {
    ordersToday: today.length,
    ordersTodayChange: (today.length - yesterdayCount()) / Math.max(1, yesterdayCount()),
    toPack,
    toPackChange: toPack - toPackSameTimeYesterday,
    avgOrderValue,
    avgOrderValueChange:
      (avgOrderValue - avgOrderValuePrevious30Days) / avgOrderValuePrevious30Days,
    onTimeRate,
    onTimeRateChange: onTimeRate - onTimeRatePrevious30Days,
  };
}

// ---- Order detail (08-order-detail) ----

/** GST in percent. Catalogue prices include it, so a total splits into taxable value + GST. */
const GST_RATE = 18;

/** The mock clock: statuses are as of this time on TODAY (see src/mocks/orders.ts). */
export const NOW_TIME = '14:10';

const pad = (n: number) => String(n).padStart(2, '0');

/** Date and time text shifted by whole minutes (text arithmetic, no clock, no time zone). */
function addMinutes(date: string, time: string, minutes: number): { date: string; time: string } {
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  const total = Date.UTC(y, m - 1, d) / 60_000 + h * 60 + min + minutes;
  const day = Math.floor(total / 1440);
  const ms = day * 86_400_000;
  const iso = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC' }).format(ms);
  const rest = total - day * 1440;
  return { date: iso, time: `${pad(Math.floor(rest / 60))}:${pad(rest % 60)}` };
}

/** "Today, 8:05 am", "Yesterday, 6:30 pm", then "29 Nov, 1:23 pm". */
export function formatWhen(date: string, time: string): string {
  const ago = daysBefore(date);
  const [h, m] = time.split(':').map(Number);
  const clock = `${h % 12 === 0 ? 12 : h % 12}:${pad(m)} ${h >= 12 ? 'pm' : 'am'}`;
  const MONTHS = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const day =
    ago === 0
      ? 'Today'
      : ago === 1
        ? 'Yesterday'
        : `${Number(date.slice(8))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;
  return `${day}, ${clock}`;
}

/** Invoice numbers run alongside order numbers (08: order #1046, INV-20481). */
const invoiceNumber = (id: number) => `INV-${19435 + id}`;

/**
 * Steps that have happened. Placed and invoiced (a minute later) come from the record; later
 * steps have no recorded times in the mock, so they use fixed offsets after placing: packed
 * +40 min, out for delivery +90 min, delivered +3 h, returned +5 h. Today's steps never pass
 * the mock clock.
 */
function orderEvents(o: Order, customerName: string): OrderDetail['events'] {
  const at = (minutes: number) => {
    let t = addMinutes(o.date, o.time, minutes);
    if (t.date > TODAY || (t.date === TODAY && t.time > NOW_TIME))
      t = { date: TODAY, time: NOW_TIME };
    return formatWhen(t.date, t.time);
  };
  const reached = (s: OrderStatus[]) => s.includes(o.status);
  const events: OrderDetail['events'] = {
    placed: { at: formatWhen(o.date, o.time), detail: `by ${customerName}` },
    invoiced: { at: at(1), detail: invoiceNumber(o.id) },
  };
  if (reached(['packed', 'dispatched', 'delivered', 'returned']))
    events.packed = { at: at(40), detail: 'Store team' };
  if (reached(['dispatched', 'delivered', 'returned']))
    events.dispatched = { at: at(90), detail: 'With the delivery executive' };
  if (reached(['delivered', 'returned']))
    events.delivered = {
      at: at(180),
      detail: o.onTime === undefined ? '' : o.onTime ? 'On time' : 'Late',
    };
  if (reached(['returned'])) events.returned = { at: at(300), detail: 'Sent back by the customer' };
  return events;
}

/** Every order id, for prerendering the detail pages. */
export async function getOrderIds(): Promise<number[]> {
  return orders.map((o) => o.id);
}

const ordersPerCustomer = new Map<string, number>();
for (const o of orders)
  ordersPerCustomer.set(o.customerId, (ordersPerCustomer.get(o.customerId) ?? 0) + 1);

/**
 * One order for the detail page, or null. Built from the same record and row as the Orders
 * list, so units, total, status, payment and customer always match the list.
 */
export async function getOrder(id: number): Promise<OrderDetail | null> {
  const o = orders.find((order) => order.id === id);
  const row = indexed.find((r) => r.row.id === id)?.row;
  if (!o || !row) return null;
  const c = customerById.get(o.customerId);
  const lines: OrderLine[] = o.items.map((item) => {
    const p = productById.get(item.productId);
    const price = p?.price ?? 0;
    return {
      productId: item.productId,
      name: p?.name ?? 'Unknown product',
      unit: p?.unit ?? '',
      sku: p?.sku ?? '',
      quantity: item.quantity,
      price,
      total: price * item.quantity,
    };
  });
  const total = row.total;
  const delivery = 0;
  const subtotal = Math.round((total - delivery) / (1 + GST_RATE / 100));
  return {
    id: o.id,
    ref: row.ref,
    date: o.date,
    time: o.time,
    daysAgo: row.daysAgo,
    status: o.status,
    payment: o.payment,
    customer: {
      id: o.customerId,
      name: row.customerName,
      kind: c?.kind ?? null,
      email: c?.email ?? null,
      phone: c?.phone ?? null,
      address: c?.address ?? null,
      area: row.area,
      orderCount: ordersPerCustomer.get(o.customerId) ?? 0,
    },
    lines,
    units: row.itemCount,
    subtotal,
    delivery,
    gst: total - delivery - subtotal,
    gstRate: GST_RATE,
    total,
    paid: o.payment === 'paid' ? total : 0,
    events: orderEvents(o, row.customerName),
  };
}

/**
 * Delivery executives for dispatch.
 * TODO(staff): replace with delivery staff from the Staff data once that screen exists.
 */
const DRIVERS: Driver[] = [
  { id: 'drv-ravi', name: 'Ravi Kumar' },
  { id: 'drv-salma', name: 'Salma Begum' },
  { id: 'drv-praveen', name: 'Praveen Reddy' },
  { id: 'drv-imran', name: 'Imran Khan' },
];

/** Slots still open at the mock clock (2:10 pm). The first is the default. */
const SLOTS: DeliverySlot[] = [
  { id: 'today-14', label: 'Today, 2:00 pm to 4:00 pm' },
  { id: 'today-16', label: 'Today, 4:00 pm to 6:00 pm' },
  { id: 'today-18', label: 'Today, 6:00 pm to 8:00 pm' },
  { id: 'tomorrow-09', label: 'Tomorrow, 9:00 am to 11:00 am' },
];

export async function getDispatchOptions(): Promise<{ drivers: Driver[]; slots: DeliverySlot[] }> {
  return { drivers: DRIVERS, slots: SLOTS };
}

/** Ids of the orders still to pack, and which of them were placed today. */
export async function getToPackIds(): Promise<{ all: number[]; today: number[] }> {
  const toPack = orders.filter((o) => o.status === 'to-pack');
  return {
    all: toPack.map((o) => o.id),
    today: toPack.filter((o) => o.date === TODAY).map((o) => o.id),
  };
}
