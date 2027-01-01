import { formatINR, formatNumber } from '@/lib/format';
import type { SearchGroup, SearchIndex, SearchResult } from '@/types/search';
import type { SessionChanges } from './rules';

/*
 * Quick search (19). Pure, so the dialog runs it in the browser on every keystroke against the
 * index the layout sends (getSearchIndex in searchIndex.ts). Case insensitive, no fuzzy matching:
 *   products   name or SKU contains the query
 *   customers  name contains the query
 *   orders     the order number starts with the digits typed ("#12", "1248")
 * Within a group: names that start with the query first, then a word that starts with it, then
 * the rest, keeping the index order. At most three per group. Actions: all of them before
 * anything is typed, then the ones whose name matches, or all again when nothing else does.
 */

export const SEARCH_GROUP_LABELS: Record<SearchGroup, string> = {
  products: 'Products',
  customers: 'Customers',
  orders: 'Orders',
  actions: 'Actions',
};

export const MAX_PER_GROUP = 3;

const action = (id: string, label: string, href: string): SearchResult => ({
  id: `action-${id}`,
  group: 'actions',
  label,
  href,
});

/** Every record that can be created, most used first. */
export const SEARCH_ACTIONS: SearchResult[] = [
  action('booking', 'New booking', '/bookings/new'),
  action('order', 'Create order', '/orders/new'),
  action('customer', 'Add customer', '/customers/new'),
  action('product', 'Add product', '/products/new'),
  action('contract', 'New contract', '/contracts/new'),
  action('ticket', 'New ticket', '/complaints/new'),
  action('staff', 'Add staff', '/staff/new'),
  action('invoice', 'Create invoice', '/finance/invoices/new'),
  action('receipt', 'Record receipt', '/vendors/receipts/new'),
  action('purchase', 'New purchase order', '/vendors/orders/new'),
  action('vendor', 'Add vendor', '/vendors/new'),
  action('discount', 'Create discount', '/discounts/new'),
];

function rank(name: string, needle: string): number {
  const lower = name.toLowerCase();
  if (lower.startsWith(needle)) return 0;
  if (lower.split(/\s+/).some((word) => word.startsWith(needle))) return 1;
  return lower.includes(needle) ? 2 : -1;
}

function best<T>(items: T[], score: (item: T) => number): T[] {
  return items
    .map((item, index) => ({ item, index, score: score(item) }))
    .filter((r) => r.score >= 0)
    .sort((a, b) => a.score - b.score || a.index - b.index)
    .slice(0, MAX_PER_GROUP)
    .map((r) => r.item);
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

/** The index with this session's records: new customers, orders and products, and live stock. */
export function withSessionSearch(
  index: SearchIndex,
  changes: Pick<SessionChanges, 'customers' | 'orders' | 'products'>,
  stock: Map<string, { available: number }>,
): SearchIndex {
  const saved = changes.products;
  return {
    products: [
      ...index.products
        // An edited product is listed from its saved values, sizes included.
        .filter((p) => !saved[p.productId])
        .map((p) =>
          p.id === p.productId ? { ...p, stock: stock.get(p.id)?.available ?? p.stock } : p,
        ),
      ...Object.values(saved).map((p) => ({
        id: p.id,
        productId: p.id,
        name: p.name,
        sku: p.sku,
        stock: stock.get(p.id)?.available ?? 0,
      })),
    ],
    customers: [
      ...index.customers,
      ...changes.customers.map((c) => ({ id: c.id, name: c.name, area: c.area })),
    ],
    orders: [
      ...[...changes.orders]
        .reverse()
        .map((o) => ({ id: o.id, customerName: o.customerName, total: o.total })),
      ...index.orders,
    ],
  };
}

/**
 * Results in display order: Products, Customers, Orders, then Actions. canOpen: only what the
 * person's role includes is found.
 */
export function searchIndex(
  index: SearchIndex,
  query: string,
  canOpen: (href: string) => boolean,
): SearchResult[] {
  const needle = query.trim().toLowerCase();
  const allowed = SEARCH_ACTIONS.filter((a) => canOpen(a.href));
  if (!needle) return allowed;

  const products = best(index.products, (p) => {
    const byName = rank(p.name, needle);
    if (byName >= 0) return byName;
    return p.sku.toLowerCase().includes(needle) ? 3 : -1;
  }).map<SearchResult>((p) => ({
    id: `product-${p.id}`,
    group: 'products',
    label: p.name,
    detail: `${formatNumber(p.stock)} in stock`,
    initials: initials(p.name),
    href: `/products/${p.productId}`,
  }));

  const customers = best(index.customers, (c) => rank(c.name, needle)).map<SearchResult>((c) => ({
    id: `customer-${c.id}`,
    group: 'customers',
    label: c.name,
    detail: c.area,
    initials: initials(c.name),
    href: `/customers/${c.id}`,
  }));

  const digits = needle.replace(/^#/, '').trim();
  const orders = /^\d+$/.test(digits)
    ? best(index.orders, (o) => (String(o.id).startsWith(digits) ? 0 : -1)).map<SearchResult>(
        (o) => ({
          id: `order-${o.id}`,
          group: 'orders',
          label: `Order #${o.id} · ${formatINR(o.total)}`,
          detail: o.customerName,
          href: `/orders/${o.id}`,
        }),
      )
    : [];

  const records = [...products, ...customers, ...orders].filter((r) => canOpen(r.href));
  const actions = allowed.filter((a) => rank(a.label, needle) >= 0);
  return [...records, ...(records.length + actions.length > 0 ? actions : allowed)];
}
