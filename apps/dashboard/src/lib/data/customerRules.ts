/*
 * Customer rules shared by the server data layer and the browser (the Customers page filters
 * its rows here, so customers added in this session show with the stored ones). Pure functions
 * over plain records: no mock imports and no 'server-only'.
 */
import type {
  CustomerActivity,
  CustomerDetail,
  CustomerRow,
  CustomerTab,
  NewCustomer,
} from '@/types/customer';
import type { NewBooking } from '@/types/booking';
import type { NewOrder } from '@/types/order';
import { INDUSTRY_LABELS } from './industryRules';

export const CUSTOMER_TABS: readonly CustomerTab[] = [
  'all',
  'contract',
  'retail',
  'overdue',
  'low-stock',
];
export const CUSTOMER_TAB_LABELS: Record<CustomerTab, string> = {
  all: 'All',
  contract: 'Contract',
  retail: 'Retail',
  overdue: 'Overdue',
  'low-stock': 'Low on materials',
};

export const IN_CUSTOMER_TAB: Record<CustomerTab, (r: CustomerRow) => boolean> = {
  all: () => true,
  contract: (r) => r.kind === 'contract',
  retail: (r) => r.kind === 'retail',
  overdue: (r) => r.overdue,
  'low-stock': (r) => r.lowMaterials > 0,
};

/** Customer name, area and industry, case-insensitive. */
export function customerMatches(row: CustomerRow, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return [row.name, row.area, INDUSTRY_LABELS[row.industry]].some((text) =>
    text.toLowerCase().includes(needle),
  );
}

/** Biggest customers first; ties by name. */
export const bySpent = (a: CustomerRow, b: CustomerRow) =>
  b.spent - a.spent || a.name.localeCompare(b.name);

export function customerCounts(rows: CustomerRow[]): Record<CustomerTab, number> {
  return Object.fromEntries(
    CUSTOMER_TABS.map((tab) => [tab, rows.filter(IN_CUSTOMER_TAB[tab]).length]),
  ) as Record<CustomerTab, number>;
}

/** A customer added in this session, as the list and panel show it: no orders or bookings yet. */
export function newCustomerDetail(
  c: NewCustomer,
  since: string,
  serviceLabel: string,
): CustomerDetail {
  return {
    id: c.id,
    name: c.name,
    area: c.area,
    kind: c.kind,
    orders: 0,
    spent: 0,
    outstanding: 0,
    overdue: false,
    industry: c.profile.industry,
    lowMaterials: 0,
    phone: c.phone ?? null,
    profile: c.profile,
    since,
    sites: [{ ...c.site, serviceLabel }],
    activity: [],
  };
}

/**
 * Customers with this session's orders and bookings counted in, the way the stored figures
 * are: orders and spent take every new order (all placed today), outstanding the unpaid ones,
 * and spent the bookings dated up to today. New orders head the activity.
 */
export function withSessionRecords(
  customers: CustomerDetail[],
  orders: NewOrder[],
  bookings: NewBooking[],
  today: string,
  orderActivity: (o: NewOrder) => CustomerActivity,
): CustomerDetail[] {
  if (orders.length === 0 && bookings.length === 0) return customers;
  return customers.map((c) => {
    const own = orders.filter((o) => o.customerId === c.id);
    const booked = bookings.filter((b) => b.customerId === c.id && b.date <= today);
    if (own.length === 0 && booked.length === 0) return c;
    const unpaid = own.filter((o) => o.payment !== 'paid');
    return {
      ...c,
      orders: c.orders + own.length,
      spent:
        c.spent +
        own.reduce((sum, o) => sum + o.total, 0) +
        booked.reduce((sum, b) => sum + b.amount, 0),
      outstanding: c.outstanding + unpaid.reduce((sum, o) => sum + o.total, 0),
      activity: [...own.map(orderActivity).reverse(), ...c.activity].slice(
        0,
        Math.max(3, c.activity.length),
      ),
    };
  });
}

/** The next customer id after the stored ones and this session's: "cus-061". */
export function nextCustomerId(ids: string[]): string {
  const max = Math.max(0, ...ids.map((id) => Number(id.replace('cus-', '')) || 0));
  return `cus-${String(max + 1).padStart(3, '0')}`;
}

// ---- Add customer: field rules ----

/**
 * GSTIN: 2-digit state code, the 10-character PAN (5 letters, 4 digits, 1 letter), the entity
 * number (1 to 9 or a letter), the letter Z, then a check character.
 */
const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const isGstin = (text: string) => GSTIN.test(text.trim().toUpperCase());

/** The 10 digits of an Indian mobile number (starts 6 to 9), with an optional +91 or 0 before it. */
export function mobileDigits(text: string): string | null {
  const digits = text.replace(/[\s()-]/g, '').replace(/^(\+91|0091|0)/, '');
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

/** "+91 98480 12345", the format the stored customers use. */
export const formatMobile = (digits: string) => `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;

export const isEmail = (text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(text.trim());
