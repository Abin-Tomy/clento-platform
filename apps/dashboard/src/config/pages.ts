import { findNavItem } from '@/config/nav';

export interface PageMeta {
  breadcrumb: string;
  title: string;
  subtitle: string;
}

interface PageConfig {
  /**
   * Shown above the title, written out per page (never derived from the path).
   * Top-level pages (Workspace) show only their name; other pages use "Group / Page".
   */
  breadcrumb: string;
  /** Placeholder one-liner until each page is built. */
  subtitle: string;
  /**
   * Pages that are not rail items, or whose title differs from the rail label (05-bookings:
   * "Service bookings"). Otherwise the title is the rail label.
   */
  title?: string;
}

const PAGES: Record<string, PageConfig> = {
  // Workspace (top level)
  '/overview': { breadcrumb: 'Overview', subtitle: 'Today across bookings, orders and staff.' },
  // Services
  '/bookings': {
    breadcrumb: 'Services / Bookings',
    title: 'Service bookings',
    // The page shows today's live counts instead (getBookingSummary).
    subtitle: 'Housekeeping bookings and their schedules.',
  },
  '/bookings/new': {
    breadcrumb: 'Services / Bookings',
    title: 'New booking',
    subtitle: 'New booking · not saved yet',
  },
  '/assign-staff': {
    breadcrumb: 'Services / Assign staff',
    title: 'Assign staff',
    subtitle: 'Pick a booking, choose people, notify them in one step',
  },
  '/contracts': {
    breadcrumb: 'Services / Contracts',
    subtitle: 'Recurring service agreements with customers. Track value, renewals and scope.',
  },
  '/contracts/new': {
    breadcrumb: 'Services / Contracts',
    title: 'New contract',
    subtitle: 'New contract · not saved yet',
  },
  '/contracts/[id]': {
    breadcrumb: 'Services / Contracts / {ref}',
    title: '{title}',
    subtitle: '{ref} · {customer} · {period}',
  },
  // Sales
  '/orders': {
    breadcrumb: 'Sales & finance / Orders',
    subtitle: 'Product orders from customers. Pack, dispatch and track in one list.',
  },
  '/orders/new': {
    breadcrumb: 'Sales & finance / Orders',
    title: 'Create order',
    subtitle: 'New order · not saved yet',
  },
  '/orders/[id]': {
    breadcrumb: 'Sales & finance / Orders / {ref}',
    title: 'Order {ref}',
    subtitle: '{placed} · {customer} · {area}',
  },
  '/discounts': {
    breadcrumb: 'Sales & finance / Discounts',
    subtitle: 'Coupon codes customers enter when they order.',
  },
  '/discounts/new': {
    breadcrumb: 'Sales & finance / Discounts',
    title: 'Create discount',
    subtitle: 'New discount · not saved yet',
  },
  // Stock
  // The page puts the catalogue count in front: "32 products across 8 categories. Edit ...".
  '/products': {
    breadcrumb: 'Stock / Products',
    subtitle: 'Edit prices, stock and visibility from one list.',
  },
  // Dynamic routes: {name} is filled in by getPageMeta(href, { name }).
  '/products/new': {
    breadcrumb: 'Stock / Products / Add product',
    title: 'Add product',
    subtitle: 'New product · not saved yet',
  },
  '/products/[id]': {
    breadcrumb: 'Stock / Products / {name}',
    title: '{name}',
    subtitle: 'Edit product',
  },
  '/inventory': {
    breadcrumb: 'Stock / Inventory',
    subtitle: 'Track stock across warehouses. Reorder before products run out.',
  },
  '/stores': {
    breadcrumb: 'Stock / Stores',
    subtitle: 'What each shop has on its shelves, and the stock it has asked for.',
  },
  '/stores/[id]': {
    breadcrumb: 'Stock / Stores / {name}',
    title: '{name}',
    subtitle: '{address}',
  },
  '/stores/[id]/add': {
    breadcrumb: 'Stock / Stores / {name}',
    title: 'Add stock',
    subtitle: 'Scan a barcode, then enter the batch · {name}',
  },
  '/vendors': {
    breadcrumb: 'Stock / Vendors',
    subtitle: 'Who Clento buys from, what they supply, and every order and delivery.',
  },
  '/vendors/[id]': {
    breadcrumb: 'Stock / Vendors / {name}',
    title: '{name}',
    subtitle: '{supplies}',
  },
  '/vendors/new': {
    breadcrumb: 'Stock / Vendors',
    title: 'Add vendor',
    subtitle: 'New vendor · not saved yet',
  },
  '/vendors/receipts/new': {
    breadcrumb: 'Stock / Vendors / Goods received',
    title: 'Record receipt',
    subtitle: 'New receipt · not saved yet',
  },
  '/vendors/orders/new': {
    breadcrumb: 'Stock / Vendors / Purchase orders',
    title: 'New purchase order',
    subtitle: 'New order to a vendor · not saved yet',
  },
  // People
  '/customers': {
    breadcrumb: 'People / Customers',
    subtitle: 'The businesses Clento works for, and everything about each one.',
  },
  '/customers/[id]': {
    breadcrumb: 'People / Customers / {name}',
    title: '{name}',
    subtitle: '{industry} · {area}',
  },
  '/customers/new': {
    breadcrumb: 'People / Customers',
    title: 'Add customer',
    subtitle: 'New customer · not saved yet',
  },
  '/staff': {
    breadcrumb: 'People / Staff',
    // The page puts "N people across M sites." in front, from the data.
    subtitle: 'Attendance, performance and documents.',
  },
  '/staff/[id]': {
    breadcrumb: 'People / Staff / {name}',
    title: '{name}',
    subtitle: '{role} · {place}',
  },
  '/staff/new': {
    breadcrumb: 'People / Staff',
    title: 'Add staff',
    subtitle: 'New person · not saved yet',
  },
  '/live-map': {
    breadcrumb: 'People / Live map',
    subtitle: 'Where the staff and drivers on duty are right now.',
  },
  '/complaints': {
    breadcrumb: 'People / Complaints',
    title: 'Complaints and support',
    subtitle: 'Resolve issues quickly. Every ticket links to the booking and staff.',
  },
  '/complaints/new': {
    breadcrumb: 'People / Complaints',
    title: 'New ticket',
    subtitle: 'New ticket · not saved yet',
  },
  // Business
  '/finance': {
    breadcrumb: 'Sales & finance / Finance',
    subtitle: 'Revenue, expenses, invoices and GST in one view.',
  },
  '/finance/invoices': {
    breadcrumb: 'Sales & finance / Finance',
    title: 'Invoices',
    subtitle: 'Every order’s invoice, and the drafts you are writing.',
  },
  '/finance/invoices/new': {
    breadcrumb: 'Sales & finance / Finance / Invoices',
    title: 'Create invoice',
    subtitle: 'New invoice · not saved yet',
  },
  '/settings': {
    breadcrumb: 'Settings',
    subtitle: 'Team members, roles and permissions, and cities.',
  },
};

/**
 * href is the route as written in the app folder, e.g. "/orders" or "/products/[id]".
 * values fills {placeholders} in a dynamic route's breadcrumb, title and subtitle.
 */
export function getPageMeta(href: string, values: Record<string, string> = {}): PageMeta {
  const page = PAGES[href];
  if (!page) throw new Error(`No page config for ${href}`);
  const title = page.title ?? findNavItem(href)?.item.label;
  if (!title) throw new Error(`No title for ${href}: add it to the nav config or to PAGES`);
  const fill = (text: string) =>
    text.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
  return { breadcrumb: fill(page.breadcrumb), title: fill(title), subtitle: fill(page.subtitle) };
}
