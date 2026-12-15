import { formatINR, formatNumber } from '@/lib/format';
import type { SearchGroup, SearchIndex, SearchResult } from '@/types/search';

/*
 * Quick search (19). Pure, so the dialog runs it in the browser on every keystroke against the
 * index the layout sends (getSearchIndex in searchIndex.ts). Case insensitive, no fuzzy matching:
 *   products   name or SKU contains the query
 *   customers  name contains the query
 *   orders     the order number starts with the digits typed ("#12", "1248")
 * Within a group: names that start with the query first, then a word that starts with it, then
 * the rest, keeping the index order. At most three per group. Actions are always listed.
 */

export const SEARCH_GROUP_LABELS: Record<SearchGroup, string> = {
  products: 'Products',
  customers: 'Customers',
  orders: 'Orders',
  actions: 'Actions',
};

export const MAX_PER_GROUP = 3;

/** Actions offered for any query. New booking has no form yet. */
export const SEARCH_ACTIONS: SearchResult[] = [
  { id: 'action-create-product', group: 'actions', label: 'Create product', href: '/products/new' },
  // TODO(bookings): the new booking form.
  { id: 'action-new-booking', group: 'actions', label: 'New booking', disabled: true },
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

/** Results in display order: Products, Customers, Orders, then Actions. */
export function searchIndex(index: SearchIndex, query: string): SearchResult[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return SEARCH_ACTIONS;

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
    href: `/customers?c=${c.id}`,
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

  return [...products, ...customers, ...orders, ...SEARCH_ACTIONS];
}
