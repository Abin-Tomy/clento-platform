import type { ServiceId } from './booking';
import type { BusinessProfile, Industry } from './customerApp';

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

/** Customers page tabs (14). low-stock: a material at their site is running out. */
export type CustomerTab = 'all' | 'contract' | 'retail' | 'overdue' | 'low-stock';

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
  industry: Industry;
  /** Materials running low at their sites. */
  lowMaterials: number;
  phone: string | null;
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
  /** What they said about their business when they signed up. */
  profile: BusinessProfile;
  sites: (CustomerSite & { serviceLabel: string })[];
  activity: CustomerActivity[];
}

/** A customer added in this session (Add customer). */
export interface NewCustomer extends Customer {
  kind: CustomerKind;
  /** 15 characters, upper case; '' when not given. */
  gstin: string;
  contactName: string;
  /** Their business, asked as the customer app asks it. */
  profile: BusinessProfile;
  /** The first service site. */
  site: CustomerSite;
}

/** A customer as the New booking and Create order forms offer it. */
export interface CustomerChoice {
  id: string;
  name: string;
  area: string;
  /** Billing or delivery address on one line, if known. */
  address: string | null;
  sites: Pick<CustomerSite, 'id' | 'label' | 'address' | 'service' | 'staff'>[];
}
