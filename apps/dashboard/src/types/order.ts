import type { PageInfo } from './list';

/**
 * Fulfilment. to-pack: waiting in the store. packed: ready, not yet with a driver.
 * dispatched: out for delivery. delivered. returned: delivered, then sent back.
 */
export type OrderStatus = 'to-pack' | 'packed' | 'dispatched' | 'delivered' | 'returned';

/** paid. pending: invoice open, not yet due. overdue: unpaid after 14 days. */
export type PaymentStatus = 'paid' | 'pending' | 'overdue';

/**
 * How the customer pays: cash on delivery (cod; cash, for a service), UPI, bank transfer, or
 * Razorpay (cards, netbanking).
 */
export type PaymentMethod = 'cod' | 'upi' | 'bank-transfer' | 'razorpay';

export interface OrderItem {
  productId: string;
  quantity: number;
  /** Create order: the variant chosen, for a product that has variants. */
  variantId?: string;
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
  method: PaymentMethod;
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

/** Orders page tabs (07-orders). Paid and Unpaid are payment filters; the others are fulfilment. */
export type OrderTab =
  'all' | 'to-pack' | 'out-for-delivery' | 'delivered' | 'paid' | 'unpaid' | 'returns';

/** The date filter: today, or the last 7 or 30 days including today. */
export type OrderRange = 'today' | '7d' | '30d';

/** newest: placed most recently first (default). */
export type OrderSort = 'newest' | 'oldest' | 'total-desc' | 'total-asc';

/** Filters that apply to every tab. Every field is already validated. */
export interface OrderFilter {
  range: OrderRange;
  /** null: any payment status. */
  payment: PaymentStatus | null;
  /** null: any payment type. */
  method: PaymentMethod | null;
  /** Customer locality; null: all areas. */
  area: string | null;
  /** Free text over order number, customer, product name and SKU. Trimmed; '' for none. */
  q: string;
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
  method: PaymentMethod;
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
  /** Ids of the to-pack orders matching the filter, so session packing can update the count. */
  toPackIds: number[];
}

/** The four figures above the list (07-orders). Deltas are against the comparison period. */
export interface OrderSummary {
  /** Every order in the data, before any range, tab or filter (empty state: no orders yet). */
  total: number;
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

/** One line of an order, priced for display (08-order-detail). */
export interface OrderLine {
  productId: string;
  name: string;
  /** Selling unit, e.g. "Can". */
  unit: string;
  sku: string;
  quantity: number;
  /** Rupees per unit, GST included (the catalogue price). */
  price: number;
  total: number;
}

/** A step that has happened, for the timeline. */
export interface OrderEvent {
  /** "Today, 8:05 am" or "29 Nov, 1:23 pm". */
  at: string;
  /** Second part of the line, e.g. "by Nova Co-working" or the invoice number. */
  detail: string;
}

export type OrderStep = 'placed' | 'invoiced' | 'packed' | 'dispatched' | 'delivered' | 'returned';

export interface OrderCustomer {
  id: string;
  name: string;
  kind: 'contract' | 'retail' | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  area: string;
  /** All of this customer's orders. */
  orderCount: number;
}

/** Everything the order detail page shows. Figures agree with the Orders list row. */
export interface OrderDetail {
  id: number;
  ref: string;
  date: string;
  time: string;
  daysAgo: number;
  status: OrderStatus;
  payment: PaymentStatus;
  method: PaymentMethod;
  customer: OrderCustomer;
  lines: OrderLine[];
  /** Units across all lines (the list's Items column). */
  units: number;
  /** Rupees. total = subtotal + delivery + gst; total is the list's Total. */
  subtotal: number;
  delivery: number;
  gst: number;
  /** GST rate in percent; null when the lines have different rates. */
  gstRate: number | null;
  total: number;
  /** Rupees received. */
  paid: number;
  /** Steps that have happened, by step. */
  events: Partial<Record<OrderStep, OrderEvent>>;
}

/** Delivery executive (driver) for dispatch. */
export interface Driver {
  id: string;
  name: string;
  phone: string;
}

/** A delivery window that can still be booked. */
export interface DeliverySlot {
  id: string;
  label: string;
}

/** An order packed in this session (in memory until the API exists). */
export interface PackedOrder {
  id: number;
  driverId: string;
  slotId: string;
  /** Lines, so committed stock can be released. */
  items: OrderItem[];
}

/** An order created in this session (Create order), with what its row shows. */
export interface NewOrder extends Order {
  customerName: string;
  area: string;
  deliveryAddress: string;
  slotId: string;
  /** Rupees, GST included: the lines at catalogue (or variant) prices. */
  total: number;
  /** Lower-case text the list search matches: number, customer, product names and SKUs. */
  haystack: string;
}

/** A product as Create order offers it: catalogue price (GST included) and rate, and variants. */
export interface OrderProduct {
  id: string;
  name: string;
  sku: string;
  unit: string;
  /** Rupees per unit, GST included. */
  price: number;
  /** GST in percent. */
  gstRate: number;
  /** Name of the option the variants differ by, e.g. "Size". */
  variantOption: string | null;
  variants: { id: string; value: string; price: number; sku: string }[];
}
