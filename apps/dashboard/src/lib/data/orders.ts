import 'server-only';
import { customers } from '@/mocks/customers';
import { orderBaselines, orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import type {
  DeliverySlot,
  Driver,
  Order,
  OrderBaselines,
  OrderCustomer,
  OrderDetail,
  OrderLine,
  OrderStatus,
  OrderProduct,
  OrderSummary,
} from '@/types/order';
import { customerKind } from './contracts';
import {
  GST_RATE,
  ORDER_RANGES,
  ORDER_SORTS,
  ORDER_TABS,
  ORDER_TAB_LABELS,
  PAYMENT_STATUSES,
  orderProblem,
  orderSummary,
  type IndexedOrder,
} from './orderRules';
import { invoiceNumber } from './invoiceRules';
import { getDrivers } from './staff';
import { TODAY } from './today';

/*
 * Orders page data. Everything is derived from the order records, so the tabs, the figures
 * above the list and the rail badge always agree.
 */

export { ORDER_RANGES, ORDER_SORTS, ORDER_TABS, ORDER_TAB_LABELS, PAYMENT_STATUSES };

const productById = new Map(products.map((p) => [p.id, p]));
const customerById = new Map(customers.map((c) => [c.id, c]));

for (const o of orders) {
  const problem = orderProblem(o);
  if (problem) throw new Error(`Order ${o.id}: ${problem}`);
}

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

const indexed: IndexedOrder[] = orders.map((o) => {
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
      method: o.method,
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

/** Customer localities that have orders, A to Z, for the Delivery area filter. */
export async function getOrderAreas(): Promise<string[]> {
  return [...new Set(indexed.map(({ row }) => row.area).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  );
}

/**
 * The figures above the list. They ignore the list's filters.
 * toPack (the rail badge): orders with status to-pack, whatever their date.
 */
export async function getOrderSummary(): Promise<OrderSummary> {
  return orderSummary(indexed, orderBaselines);
}

/**
 * Everything the Orders page filters in the browser: every order with its search text, the
 * baselines for the figures and the delivery areas. Orders created or packed in this session
 * are applied there.
 */
export async function getOrdersData(): Promise<{
  orders: IndexedOrder[];
  baselines: OrderBaselines;
  areas: string[];
}> {
  return { orders: indexed, baselines: orderBaselines, areas: await getOrderAreas() };
}

/** Products on sale (active), A to Z, with prices, GST and variants, for Create order. */
export async function getOrderProducts(): Promise<OrderProduct[]> {
  return products
    .filter((p) => p.status === 'active')
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      unit: p.unit,
      price: p.price,
      gstRate: p.gstRate ?? GST_RATE,
      variantOption: p.variants?.length ? (p.variantOption ?? 'Option') : null,
      variants: (p.variants ?? []).map(({ id, value, price, sku }) => ({ id, value, price, sku })),
    }));
}

/** The highest stored order number, so new orders continue the sequence. */
export function maxOrderId(): number {
  return Math.max(...orders.map((o) => o.id));
}

// ---- Order detail (08-order-detail) ----

/** The mock clock: statuses are as of this time on TODAY (see src/mocks/orders.ts). */
export const NOW_TIME = '14:10';

const pad = (n: number) => String(n).padStart(2, '0');

/** Date and time text shifted by whole minutes (text arithmetic, no clock, no time zone). */
export function addMinutes(
  date: string,
  time: string,
  minutes: number,
): { date: string; time: string } {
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
    method: o.method,
    customer: {
      id: o.customerId,
      name: row.customerName,
      kind: c ? customerKind(c.id) : null,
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

/** Every customer as an order page shows them, for the pages of orders created in this session. */
export async function getOrderCustomers(): Promise<OrderCustomer[]> {
  return customers.map((c) => ({
    id: c.id,
    name: c.name,
    kind: customerKind(c.id),
    email: c.email ?? null,
    phone: c.phone ?? null,
    address: c.address ?? null,
    area: c.area,
    orderCount: ordersPerCustomer.get(c.id) ?? 0,
  }));
}

/** Slots still open at the mock clock (2:10 pm). The first is the default. */
const SLOTS: DeliverySlot[] = [
  { id: 'today-14', label: 'Today, 2:00 pm to 4:00 pm' },
  { id: 'today-16', label: 'Today, 4:00 pm to 6:00 pm' },
  { id: 'today-18', label: 'Today, 6:00 pm to 8:00 pm' },
  { id: 'tomorrow-09', label: 'Tomorrow, 9:00 am to 11:00 am' },
];

/** Delivery executives are the staff with the Driver role (Staff screen, 15). */
export async function getDispatchOptions(): Promise<{ drivers: Driver[]; slots: DeliverySlot[] }> {
  return { drivers: await getDrivers(), slots: SLOTS };
}

/** Ids of the orders still to pack, and which of them were placed today. */
export async function getToPackIds(): Promise<{ all: number[]; today: number[] }> {
  const toPack = orders.filter((o) => o.status === 'to-pack');
  return {
    all: toPack.map((o) => o.id),
    today: toPack.filter((o) => o.date === TODAY).map((o) => o.id),
  };
}
