/*
 * Order list rules shared by the server data layer and the browser (the Orders page filters its
 * rows here, so orders created and packed in this session show with the stored ones). Pure
 * functions over plain records: no mock imports and no 'server-only'.
 */
import { paginate, pageSlice } from '@/lib/list';
import { invoiceNumber } from './invoiceRules';
import type {
  NewOrder,
  OrderBaselines,
  OrderCustomer,
  OrderDetail,
  OrderFilter,
  OrderList,
  OrderProduct,
  OrderRange,
  OrderRow,
  OrderSort,
  OrderStatus,
  OrderSummary,
  OrderTab,
  OrderTabCounts,
  PackedOrder,
  PaymentMethod,
  PaymentStatus,
} from '@/types/order';

export const ORDER_TABS: readonly OrderTab[] = [
  'all',
  'to-pack',
  'out-for-delivery',
  'delivered',
  'paid',
  'unpaid',
  'returns',
];

export const ORDER_TAB_LABELS: Record<OrderTab, string> = {
  all: 'All',
  'to-pack': 'To pack',
  'out-for-delivery': 'Out for delivery',
  delivered: 'Delivered',
  paid: 'Paid',
  unpaid: 'Unpaid',
  returns: 'Returns',
};

export const ORDER_RANGES: readonly OrderRange[] = ['today', '7d', '30d'];
export const ORDER_SORTS: readonly OrderSort[] = ['newest', 'oldest', 'total-desc', 'total-asc'];
export const PAYMENT_STATUSES: readonly PaymentStatus[] = ['paid', 'pending', 'overdue'];

export const PAYMENT_METHODS: readonly PaymentMethod[] = [
  'cod',
  'upi',
  'bank-transfer',
  'razorpay',
];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cod: 'COD',
  upi: 'UPI',
  'bank-transfer': 'Bank transfer',
  razorpay: 'Razorpay',
};

/** Only an order paid by UPI can be returned (the client's rule, Jan 2027); never a COD one. */
export const canReturn = (method: PaymentMethod) => method === 'upi';

/** Why this order cannot be what it says, or null. COD is paid when it is delivered. */
export function orderProblem({
  method,
  status,
  payment,
}: {
  method: PaymentMethod;
  status: OrderStatus;
  payment: PaymentStatus;
}): string | null {
  if (status === 'returned' && !canReturn(method)) return 'only UPI orders can be returned';
  if (method === 'cod' && (status === 'delivered') !== (payment === 'paid'))
    return 'a COD order is paid when it is delivered';
  return null;
}

/**
 * The least a product order may come to, in rupees, GST included (the client's rule, Dec 2026).
 * Orders stored before the rule keep their totals.
 */
export const MIN_ORDER_VALUE = 3000;

/** Rupees still to add before an order reaches the minimum; 0 once it does. */
export const shortOfMinimum = (total: number) => Math.max(0, MIN_ORDER_VALUE - total);

/** GST in percent when a product has no rate of its own. Catalogue prices include GST. */
export const GST_RATE = 18;

/** The GST inside a GST-inclusive amount, in rupees (whole rupees, as on the order page). */
export const gstIn = (total: number, rate: number) => total - Math.round(total / (1 + rate / 100));

/** Range length in days, today included. */
const RANGE_DAYS: Record<OrderRange, number> = { today: 1, '7d': 7, '30d': 30 };

/** Which orders each tab shows. Packed orders appear under All only (07 has no Packed tab). */
const IN_TAB: Record<OrderTab, (o: OrderRow) => boolean> = {
  all: () => true,
  'to-pack': (o) => o.status === 'to-pack',
  'out-for-delivery': (o) => o.status === 'dispatched',
  delivered: (o) => o.status === 'delivered',
  paid: (o) => o.payment === 'paid',
  unpaid: (o) => o.payment !== 'paid',
  returns: (o) => o.status === 'returned',
};

const SORTS: Record<OrderSort, (a: OrderRow, b: OrderRow) => number> = {
  newest: (a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time) || b.id - a.id,
  oldest: (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.id - b.id,
  'total-desc': (a, b) => b.total - a.total || b.id - a.id,
  'total-asc': (a, b) => a.total - b.total || b.id - a.id,
};

/** One order with what the search and the on-time figure need. */
export interface IndexedOrder {
  row: OrderRow;
  /** Lower-case text the search matches: order number, customer, product names and SKUs. */
  haystack: string;
  onTime?: boolean;
}

/** Rows for the filter (range, payment status and type, area, search). The tab is not applied. */
export function filterOrders(
  orders: IndexedOrder[],
  { range, payment, method, area, q }: OrderFilter,
): OrderRow[] {
  const needle = q.toLowerCase();
  return orders
    .filter(
      ({ row, haystack }) =>
        row.daysAgo >= 0 &&
        row.daysAgo < RANGE_DAYS[range] &&
        (payment === null || row.payment === payment) &&
        (method === null || row.method === method) &&
        (area === null || row.area === area) &&
        (needle === '' || haystack.includes(needle)),
    )
    .map(({ row }) => row);
}

/** One page of the filtered rows in a tab, plus per-tab counts. */
export function orderListPage(
  rows: OrderRow[],
  tab: OrderTab,
  sort: OrderSort,
  page: number,
  pageSize: number,
): OrderList {
  const counts = Object.fromEntries(
    ORDER_TABS.map((t) => [t, rows.filter(IN_TAB[t]).length]),
  ) as OrderTabCounts;
  const inTab = rows.filter(IN_TAB[tab]).sort(SORTS[sort]);
  const info = paginate(inTab.length, page, pageSize);
  const toPackIds = rows.filter(IN_TAB['to-pack']).map((r) => r.id);
  return { rows: pageSlice(inTab, info), info, counts, toPackIds };
}

/**
 * The figures above the list. They ignore the list's filters.
 * toPack (the rail badge): orders with status to-pack, whatever their date.
 */
export function orderSummary(orders: IndexedOrder[], baselines: OrderBaselines): OrderSummary {
  const today = orders.filter(({ row }) => row.daysAgo === 0);
  const yesterday = orders.filter(({ row }) => row.daysAgo === 1).length;
  const window = orders.filter(({ row }) => row.daysAgo >= 0 && row.daysAgo < 30);
  const delivered = window.filter(({ onTime }) => onTime !== undefined);
  const toPack = orders.filter(({ row }) => row.status === 'to-pack').length;
  const avgOrderValue = Math.round(
    window.reduce((sum, { row }) => sum + row.total, 0) / Math.max(1, window.length),
  );
  const onTimeRate =
    delivered.filter(({ onTime }) => onTime).length / Math.max(1, delivered.length);
  const { toPackSameTimeYesterday, avgOrderValuePrevious30Days, onTimeRatePrevious30Days } =
    baselines;

  return {
    total: orders.length,
    ordersToday: today.length,
    ordersTodayChange: (today.length - yesterday) / Math.max(1, yesterday),
    toPack,
    toPackChange: toPack - toPackSameTimeYesterday,
    avgOrderValue,
    avgOrderValueChange:
      (avgOrderValue - avgOrderValuePrevious30Days) / avgOrderValuePrevious30Days,
    onTimeRate,
    onTimeRateChange: onTimeRate - onTimeRatePrevious30Days,
  };
}

/** A session order as a list row (placed today, to pack). */
export function newOrderIndexed(o: NewOrder): IndexedOrder {
  return {
    row: {
      id: o.id,
      ref: `#${o.id}`,
      date: o.date,
      time: o.time,
      daysAgo: 0,
      customerName: o.customerName,
      area: o.area,
      itemCount: o.items.reduce((sum, i) => sum + i.quantity, 0),
      payment: o.payment,
      method: o.method,
      status: o.status,
      total: o.total,
    },
    haystack: o.haystack,
  };
}

/** The parts of an order page that do not depend on the order itself. */
export interface OrderContext {
  /** The product catalogue by id. */
  products: Map<string, OrderProduct>;
  customer: OrderCustomer;
  /** When it was placed, as the timeline shows it. */
  placedAt: string;
}

/** An order created in this session, as its own page shows it. */
export function newOrderDetail(o: NewOrder, context: OrderContext): OrderDetail {
  const priced = o.items.map((item) => {
    const product = context.products.get(item.productId);
    const variant = product?.variants.find((v) => v.id === item.variantId);
    const price = variant?.price ?? product?.price ?? 0;
    return {
      gstRate: product?.gstRate ?? GST_RATE,
      line: {
        productId: item.productId,
        name: product?.name ?? 'Unknown product',
        unit: variant?.value ?? product?.unit ?? '',
        sku: variant?.sku ?? product?.sku ?? '',
        quantity: item.quantity,
        price,
        total: price * item.quantity,
      },
    };
  });
  const gst = priced.reduce((sum, p) => sum + gstIn(p.line.total, p.gstRate), 0);
  const rates = new Set(priced.map((p) => p.gstRate));
  return {
    id: o.id,
    ref: `#${o.id}`,
    date: o.date,
    time: o.time,
    daysAgo: 0,
    status: o.status,
    payment: o.payment,
    method: o.method,
    customer: { ...context.customer, address: o.deliveryAddress },
    lines: priced.map((p) => p.line),
    units: o.items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: o.total - gst,
    delivery: 0,
    gst,
    gstRate: rates.size === 1 ? [...rates][0] : null,
    total: o.total,
    paid: o.payment === 'paid' ? o.total : 0,
    events: {
      placed: { at: context.placedAt, detail: `by ${o.customerName}` },
      invoiced: { at: context.placedAt, detail: invoiceNumber(o.id) },
    },
  };
}

/** Stored orders with this session's: new orders added, packed orders marked Packed. */
export function liveOrders(
  stored: IndexedOrder[],
  created: NewOrder[],
  packed: Record<number, PackedOrder>,
): IndexedOrder[] {
  const all = [...stored, ...created.map(newOrderIndexed)];
  if (Object.keys(packed).length === 0) return all;
  return all.map((o) =>
    packed[o.row.id] ? { ...o, row: { ...o.row, status: 'packed' as const } } : o,
  );
}

/** The next order number after the stored ones and this session's. */
export function nextOrderId(maxStored: number, created: NewOrder[]): number {
  return Math.max(maxStored, ...created.map((o) => o.id)) + 1;
}
