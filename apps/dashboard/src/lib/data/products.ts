import 'server-only';
import { orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import { paginate, pageSlice } from '@/lib/list';
import type {
  Product,
  ProductDetail,
  ProductFormOptions,
  ProductList,
  ProductListQuery,
  ProductRow,
  ProductSort,
  ProductSummary,
  ProductTab,
  ProductTabCounts,
} from '@/types/product';
import { TODAY } from './today';

/*
 * Products page data. Low stock uses the same rule as Overview (stock below the reorder level),
 * so the Low stock tab, Overview's list and the Inventory badge agree.
 */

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

const isLow = (p: Product) => p.stock < p.reorderLevel;

/** All, Active, Draft and Archived are statuses (they add up to All); Low stock cuts across them. */
const IN_TAB: Record<ProductTab, (p: ProductRow) => boolean> = {
  all: () => true,
  active: (p) => p.status === 'active',
  draft: (p) => p.status === 'draft',
  'low-stock': (p) => p.low,
  archived: (p) => p.status === 'archived',
};

/** Whole days from an ISO date to TODAY, from the date text (no clock, no time zone). */
function daysBefore(iso: string): number {
  const day = (d: string) => {
    const [y, m, dd] = d.split('-').map(Number);
    return Date.UTC(y, m - 1, dd) / 86_400_000;
  };
  return day(TODAY) - day(iso);
}

/** Units ordered in the 30 days ending today, per product: the Best selling sort. */
const unitsSold = new Map<string, number>();
for (const order of orders) {
  const ago = daysBefore(order.date);
  if (ago < 0 || ago >= 30) continue;
  for (const item of order.items)
    unitsSold.set(item.productId, (unitsSold.get(item.productId) ?? 0) + item.quantity);
}

interface IndexedProduct {
  row: ProductRow;
  /** Lower-case text the search matches: name, SKU and vendor. */
  haystack: string;
  sold: number;
}

const indexed: IndexedProduct[] = products.map((p) => ({
  row: {
    id: p.id,
    name: p.name,
    sku: p.sku,
    detail: p.options ? `${p.unit} · ${p.options}` : p.unit,
    image: p.image,
    status: p.status,
    stock: p.stock,
    low: isLow(p),
    category: p.category,
    vendor: p.vendor,
    price: p.price,
  },
  haystack: [p.name, p.sku, p.vendor].join('\n').toLowerCase(),
  sold: unitsSold.get(p.id) ?? 0,
}));

const byName = (a: IndexedProduct, b: IndexedProduct) => a.row.name.localeCompare(b.row.name);

const SORTS: Record<ProductSort, (a: IndexedProduct, b: IndexedProduct) => number> = {
  'best-selling': (a, b) => b.sold - a.sold || byName(a, b),
  name: byName,
  'price-desc': (a, b) => b.row.price - a.row.price || byName(a, b),
  'price-asc': (a, b) => a.row.price - b.row.price || byName(a, b),
  'stock-asc': (a, b) => a.row.stock - b.row.stock || byName(a, b),
};

/** One page of matching products plus per-tab counts. */
export async function getProducts(query: ProductListQuery): Promise<ProductList> {
  const needle = query.q.toLowerCase();
  const matching = indexed.filter(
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

const distinct = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

/** Catalogue figures for the header and the filter options. They ignore the list's filters. */
export async function getProductSummary(): Promise<ProductSummary> {
  return {
    total: products.length,
    categories: distinct(products.map((p) => p.category)),
    vendors: distinct(products.map((p) => p.vendor)),
    lowStock: products.filter(isLow).length,
  };
}

/** Where stock sits when a product names no locations. */
const MAIN_WAREHOUSE = 'Hyderabad main warehouse';
const PRODUCT_STATUSES = ['active', 'draft', 'archived'] as const;

/** Units held for orders still to pack, per product (see the comment in src/mocks/products.ts). */
const reservedUnits = new Map<string, number>();
for (const order of orders) {
  if (order.status !== 'to-pack') continue;
  for (const item of order.items)
    reservedUnits.set(item.productId, (reservedUnits.get(item.productId) ?? 0) + item.quantity);
}

/** Every product id, for prerendering the edit pages. */
export async function getProductIds(): Promise<string[]> {
  return products.map((p) => p.id);
}

/**
 * One product for the edit form, defaults filled in, or null if the id is unknown. Reserved
 * units sit in the first location (the main warehouse), so on hand = available + reserved there.
 */
export async function getProduct(id: string): Promise<ProductDetail | null> {
  const p = products.find((product) => product.id === id);
  if (!p) return null;
  const reserved = reservedUnits.get(p.id) ?? 0;
  const locations = (p.locations ?? [{ name: MAIN_WAREHOUSE, available: p.stock }]).map(
    (loc, i) => {
      const held = i === 0 ? reserved : 0;
      return { ...loc, reserved: held, onHand: loc.available + held };
    },
  );
  return {
    id: p.id,
    name: p.name,
    description: p.description ?? '',
    status: p.status,
    price: p.price,
    compareAtPrice: p.compareAtPrice ?? null,
    cost: p.cost ?? null,
    gstRate: p.gstRate ?? null,
    hsnCode: p.hsnCode ?? '',
    sku: p.sku,
    barcode: p.barcode ?? '',
    reorderLevel: p.reorderLevel,
    category: p.category,
    vendor: p.vendor,
    tags: p.tags ?? [],
    images: [p.image, ...(p.gallery ?? [])],
    channels: p.channels ?? ['retail', 'contract'],
    variantOption: p.variantOption ?? '',
    variants: p.variants ?? [],
    locations,
    updatedAt: p.updatedAt ?? null,
  };
}

/** Suggestions for the form, from the products that exist. */
export async function getProductFormOptions(): Promise<ProductFormOptions> {
  const named = products.flatMap((p) => (p.locations ?? []).map((l) => l.name));
  return {
    categories: distinct(products.map((p) => p.category)),
    vendors: distinct(products.map((p) => p.vendor)),
    statuses: [...PRODUCT_STATUSES],
    locations: [...new Set([MAIN_WAREHOUSE, ...named])],
  };
}
