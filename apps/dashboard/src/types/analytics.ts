/** Mock input per day. Total revenue is built in src/lib/data/revenue.ts. */
export interface DailyStat {
  /** ISO date (YYYY-MM-DD). */
  date: string;
  /** Rupees from service bookings, for days without booking records or booking counts. */
  bookingsRevenue: number;
  orders: number;
}

/** Mock input per month (before the daily figures start). */
export interface MonthlyStat {
  /** YYYY-MM. */
  month: string;
  /** Rupees from service bookings. */
  bookingsRevenue: number;
  orders: number;
}

/** Where a figure came from: the records, per-service counts, or a literal / estimate. */
export type RevenueSource = 'records' | 'counts' | 'literal' | 'estimate';

/** One day's revenue: revenue = bookingsRevenue + ordersRevenue. */
export interface DailyRevenue {
  date: string;
  bookingsRevenue: number;
  ordersRevenue: number;
  revenue: number;
  orders: number;
  bookingsSource: Exclude<RevenueSource, 'estimate'>;
  ordersSource: Extract<RevenueSource, 'records' | 'estimate'>;
}

/** One month's revenue: revenue = bookingsRevenue + ordersRevenue. */
export interface MonthlyRevenue {
  /** YYYY-MM. */
  month: string;
  bookingsRevenue: number;
  ordersRevenue: number;
  revenue: number;
  orders: number;
}

/** Weekly: one point per day for the last 30 days. Monthly: one point per month for 12 months. */
export type RevenueRange = 'weekly' | 'monthly';

export interface RevenuePoint {
  /** ISO date (weekly) or YYYY-MM (monthly). */
  key: string;
  /** Revenue of this day or month, in rupees. */
  revenue: number;
  orders: number;
  /** Plotted value: trailing 7-day revenue (weekly) or the month's revenue (monthly). */
  plotted: number;
  /** Same measure one period earlier: 30 days earlier (weekly) or a year earlier (monthly). */
  previous: number;
}

export interface RevenueSeries {
  range: RevenueRange;
  points: RevenuePoint[];
}
