/** What quick search (Ctrl K) looks through. Small on purpose: it ships with every page. */
export interface SearchIndex {
  /** Products and their size variants (Floor cleaner 1 L is a variant of Floor cleaner 5 L). */
  products: { id: string; productId: string; name: string; sku: string; stock: number }[];
  customers: { id: string; name: string; area: string }[];
  orders: { id: number; customerName: string; total: number }[];
}

export type SearchGroup = 'products' | 'customers' | 'orders' | 'actions';

export interface SearchResult {
  id: string;
  group: SearchGroup;
  label: string;
  /** Second line, e.g. "184 in stock". */
  detail?: string;
  /** Avatar initials for products and customers. */
  initials?: string;
  href?: string;
  /** Shown but not selectable (an action that is not built yet). */
  disabled?: boolean;
}
