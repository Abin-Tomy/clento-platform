/*
 * Product list rules shared by the server data layer and the browser (the Products page filters
 * its rows here, so products added or edited in this session show with the stored ones). Pure
 * functions over plain records: no mock imports and no 'server-only'.
 *
 * Low stock is the same rule as Overview (available stock below the reorder level), so the Low
 * stock tab, Overview's list and the Inventory badge agree.
 */
import { paginate, pageSlice } from '@/lib/list';
import type {
  IndexedProduct,
  ProductList,
  ProductListQuery,
  ProductRow,
  ProductSort,
  ProductSummary,
  ProductTab,
  ProductTabCounts,
  SavedProduct,
} from '@/types/product';
import type { OrderProduct } from '@/types/order';
import { GST_RATE } from './orderRules';

export const PRODUCT_TABS: readonly ProductTab[] = [
  'all',
  'active',
  'draft',
  'low-stock',
  'archived',
];

export const PRODUCT_TAB_LABELS: Record<ProductTab, string> = {
  all: 'All',
  active: 'Active',
  draft: 'Draft',
  'low-stock': 'Low stock',
  archived: 'Archived',
};

export const PRODUCT_SORTS: readonly ProductSort[] = [
  'best-selling',
  'name',
  'price-desc',
  'price-asc',
  'stock-asc',
];

/** All, Active, Draft and Archived are statuses (they add up to All); Low stock cuts across them. */
const IN_TAB: Record<ProductTab, (p: ProductRow) => boolean> = {
  all: () => true,
  active: (p) => p.status === 'active',
  draft: (p) => p.status === 'draft',
  'low-stock': (p) => p.low,
  archived: (p) => p.status === 'archived',
};

const byName = (a: IndexedProduct, b: IndexedProduct) => a.row.name.localeCompare(b.row.name);

const SORTS: Record<ProductSort, (a: IndexedProduct, b: IndexedProduct) => number> = {
  'best-selling': (a, b) => b.sold - a.sold || byName(a, b),
  name: byName,
  'price-desc': (a, b) => b.row.price - a.row.price || byName(a, b),
  'price-asc': (a, b) => a.row.price - b.row.price || byName(a, b),
  'stock-asc': (a, b) => a.row.stock - b.row.stock || byName(a, b),
};

export const productHaystack = (p: { name: string; sku: string; vendor: string }) =>
  [p.name, p.sku, p.vendor].join('\n').toLowerCase();

/** "4 sizes" from the option's name and how many variants there are; none for a single option. */
function optionSummary(p: SavedProduct): string | null {
  if (p.variants.length < 2) return null;
  const option = p.variantOption.trim().toLowerCase();
  return `${p.variants.length} ${option ? `${option}s` : 'variants'}`;
}

/** The stored products with this session's edits and additions, and live stock. */
export function liveProducts(
  stored: IndexedProduct[],
  saved: Record<string, SavedProduct>,
  stock: Map<string, { available: number; low: boolean }>,
): IndexedProduct[] {
  const known = new Map(stored.map((p) => [p.row.id, p]));
  const edited = Object.values(saved).map((p): IndexedProduct => {
    const before = known.get(p.id);
    const unit = before?.unit ?? 'Unit';
    const options = optionSummary(p);
    return {
      row: {
        id: p.id,
        name: p.name,
        sku: p.sku,
        detail: options ? `${unit} · ${options}` : unit,
        image: p.images[0] ?? '',
        status: p.status,
        stock: 0,
        low: false,
        category: p.category,
        vendor: p.vendor,
        price: p.price,
      },
      haystack: productHaystack(p),
      sold: before?.sold ?? 0,
      unit,
    };
  });
  return [...stored.filter((p) => !saved[p.row.id]), ...edited].map((p) => {
    const now = stock.get(p.row.id);
    return now ? { ...p, row: { ...p.row, stock: now.available, low: now.low } } : p;
  });
}

/** Create order's catalogue with this session's edits and additions: active products, A to Z. */
export function withSavedOrderProducts(
  stored: OrderProduct[],
  saved: Record<string, SavedProduct>,
): OrderProduct[] {
  if (Object.keys(saved).length === 0) return stored;
  const known = new Map(stored.map((p) => [p.id, p]));
  return [
    ...stored.filter((p) => !saved[p.id]),
    ...Object.values(saved)
      .filter((p) => p.status === 'active')
      .map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        unit: known.get(p.id)?.unit ?? 'Unit',
        price: p.price,
        gstRate: p.gstRate ?? GST_RATE,
        variantOption: p.variants.length > 0 ? p.variantOption || 'Option' : null,
        variants: p.variants.map(({ id, value, price, sku }) => ({ id, value, price, sku })),
      })),
  ].sort((a, b) => a.name.localeCompare(b.name));
}

/** One page of matching products plus per-tab counts. */
export function productList(products: IndexedProduct[], query: ProductListQuery): ProductList {
  const needle = query.q.toLowerCase();
  const matching = products.filter(
    ({ row, haystack }) =>
      (query.category === null || row.category === query.category) &&
      (query.vendor === null || row.vendor === query.vendor) &&
      (needle === '' || haystack.includes(needle)),
  );
  const counts = Object.fromEntries(
    PRODUCT_TABS.map((tab) => [tab, matching.filter(({ row }) => IN_TAB[tab](row)).length]),
  ) as ProductTabCounts;
  const inTab = matching.filter(({ row }) => IN_TAB[query.tab](row)).sort(SORTS[query.sort]);
  const info = paginate(inTab.length, query.page, query.pageSize);
  return { rows: pageSlice(inTab, info).map(({ row }) => row), info, counts };
}

const distinct = (values: string[]) =>
  [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

/** Catalogue figures for the header and the filter options. They ignore the list's filters. */
export function productSummary(products: IndexedProduct[]): ProductSummary {
  return {
    total: products.length,
    categories: distinct(products.map((p) => p.row.category)),
    vendors: distinct(products.map((p) => p.row.vendor)),
    lowStock: products.filter((p) => p.row.low).length,
  };
}

/** A new product's id from its name, unused so far: "floor-wipes", "floor-wipes-2". */
export function newProductId(name: string, taken: (id: string) => boolean): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'product';
  // "new" is the Add product page.
  if (base !== 'new' && !taken(base)) return base;
  let n = 2;
  while (taken(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}
