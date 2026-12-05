import type { PageInfo } from './list';

/**
 * Fulfilment. to-pack: waiting in the store. packed: ready, not yet with a driver.
 * dispatched: out for delivery. delivered. returned: delivered, then sent back.
 */
export type OrderStatus = 'to-pack' | 'packed' | 'dispatched' | 'delivered' | 'returned';

/** paid. pending: invoice open, not yet due. overdue: unpaid after 14 days. */
export type PaymentStatus = 'paid' | 'pending' | 'overdue';

export interface OrderItem {
  productId: string;
  quantity: number;
}

export interface Order {
  id: number;
  customerId: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  /** When the order was placed, 24-hour HH:MM. */
  time: string;
  status: OrderStatus;
  payment: PaymentStatus;
  items: OrderItem[];
  /** Delivered or returned: whether it arrived by the promised time. */
  onTime?: boolean;
}

/** Figures from before the mock data starts, for comparisons on the Orders page. */
export interface OrderBaselines {
  /** Orders waiting to be packed at this time yesterday. */
  toPackSameTimeYesterday: number;
  /** Rupees, 30 days before the current window. */
  avgOrderValuePrevious30Days: number;
  /** 0 to 1, 30 days before the current window. */
  onTimeRatePrevious30Days: number;
}

/** Orders page tabs (07-orders). Unpaid is a payment filter; the others are fulfilment. */
export type OrderTab = 'all' | 'to-pack' | 'out-for-delivery' | 'delivered' | 'unpaid' | 'returns';

/** The date filter: today, or the last 7 or 30 days including today. */
export type OrderRange = 'today' | '7d' | '30d';

/** newest: placed most recently first (default). */
export type OrderSort = 'newest' | 'oldest' | 'total-desc' | 'total-asc';

/** Filters that apply to every tab. Every field is already validated. */
export interface OrderFilter {
  range: OrderRange;
  /** null: any payment status. */
  payment: PaymentStatus | null;
  /** Customer locality; null: all areas. */
  area: string | null;
  /** Free text over order number, customer, product name and SKU. Trimmed; '' for none. */
  q: string;
}

export interface OrderListQuery extends OrderFilter {
  tab: OrderTab;
  sort: OrderSort;
  /** 1-based. Clamped to the last page by the data layer. */
  page: number;
  pageSize: number;
}

/** One order, shaped for display. */
export interface OrderRow {
  id: number;
  /** Display reference: the order number after a hash sign. */
  ref: string;
  date: string;
  time: string;
  /** Whole days before today: 0 today, 1 yesterday. */
  daysAgo: number;
  customerName: string;
  area: string;
  /** Units across all lines. */
  itemCount: number;
  payment: PaymentStatus;
  status: OrderStatus;
  /** Rupees, the sum of its lines at current product prices. */
  total: number;
}

export type OrderTabCounts = Record<OrderTab, number>;

export interface OrderList {
  rows: OrderRow[];
  /** Paging over the rows matching the filter and tab. */
  info: PageInfo;
  /** Per tab for the filter, ignoring the selected tab, so the counts stay put. */
  counts: OrderTabCounts;
}

/** The four figures above the list (07-orders). Deltas are against the comparison period. */
export interface OrderSummary {
  ordersToday: number;
  /** Percent change against yesterday's order count. */
  ordersTodayChange: number;
  /** Orders waiting to be packed (all of them are today's). The rail badge. */
  toPack: number;
  /** Against the same time yesterday, in orders. */
  toPackChange: number;
  /** Rupees, last 30 days. */
  avgOrderValue: number;
  /** Percent change against the previous 30 days. */
  avgOrderValueChange: number;
  /** 0 to 1: delivered or returned orders in the last 30 days that arrived on time. */
  onTimeRate: number;
  /** Percentage points against the previous 30 days. */
  onTimeRateChange: number;
}
