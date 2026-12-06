import type { ServiceId } from './booking';
import type { PageInfo } from './list';

/** contract: a business on a service contract. retail: buys through the customer app. */
export type CustomerKind = 'contract' | 'retail';

export interface Customer {
  id: string;
  /** Company or site name. */
  name: string;
  /** Hyderabad locality. */
  area: string;
  /** ISO date (YYYY-MM-DD) the customer signed up. */
  joinedOn: string;

  // Order detail (08). Optional: a customer without them shows dashes.
  /**
   * Kind as first stored (step 10, from order counts). Screens no longer read it: they use
   * customerKind() in lib/data/contracts.ts, which follows the contracts in force.
   */
  kind?: CustomerKind;
  /** Billing contact. */
  email?: string;
  /** Display format, e.g. "+91 98480 12345". */
  phone?: string;
  /** Delivery address on one line. */
  address?: string;
}

/** A place the customer gets service at (14-customers, Sites and locations). */
export interface CustomerSite {
  id: string;
  customerId: string;
  /** Building or block, e.g. "Tower A". */
  label: string;
  /** Short address line: label, plot and area. */
  address: string;
  service: ServiceId;
  /** Crew size normally sent to the site. */
  staff: number;
  status: 'active' | 'paused';
}

/** Customers page tabs (14). */
export type CustomerTab = 'all' | 'contract' | 'retail' | 'overdue';

export interface CustomerListQuery {
  tab: CustomerTab;
  q: string;
  page: number;
  pageSize: number;
  /** ?c=: the selected customer. Unknown ids fall back to the first row. */
  selected: string | null;
  /** True when ?page= is in the URL; otherwise the page holding the selected customer opens. */
  pageGiven: boolean;
}

export interface CustomerRow {
  id: string;
  name: string;
  area: string;
  kind: CustomerKind;
  /** Orders in the orders data. */
  orders: number;
  /** Orders total plus completed bookings, in rupees. */
  spent: number;
  /** Orders with payment pending or overdue, in rupees. */
  outstanding: number;
  overdue: boolean;
}

export interface CustomerActivity {
  id: string;
  /** Bold part, e.g. "Order #1048". */
  subject: string;
  /** Rest of the line, e.g. "placed · ₹18,420". */
  text: string;
  /** "Today, 9:12 am", "1 Dec, 4:20 pm". */
  when: string;
  /** Link to the record, when it has a screen. */
  href?: string;
}

export interface CustomerDetail extends CustomerRow {
  /** "Mar 2026". */
  since: string;
  sites: (CustomerSite & { serviceLabel: string })[];
  activity: CustomerActivity[];
}

export interface CustomerList {
  rows: CustomerRow[];
  info: PageInfo;
  counts: Record<CustomerTab, number>;
  /** Every customer, before search and tab (empty state: no customers yet). */
  total: number;
  /** The panel's customer: the selected one if valid, else the first row on the page. */
  selected: CustomerDetail | null;
}
