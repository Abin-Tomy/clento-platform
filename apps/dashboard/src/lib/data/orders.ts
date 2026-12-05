import 'server-only';
import { customers } from '@/mocks/customers';
import { orderBaselines, orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import { paginate, pageSlice } from '@/lib/list';
import type {
  Order,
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
  return { rows: pageSlice(inTab, info), info, counts };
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
