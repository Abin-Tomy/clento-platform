import 'server-only';
import { orders } from '@/mocks/orders';
import { products } from '@/mocks/products';
import type {
  IndexedProduct,
  Product,
  ProductDetail,
  ProductFormOptions,
  ProductSummary,
} from '@/types/product';
import { daysBetween } from '@/lib/dates';
import { getLocations, locationName, stockLineFor } from './inventory';
import { productHaystack, productSummary } from './productRules';
import { TODAY } from './today';

/*
 * Products page data. The list's tabs, sorts and filters are in productRules.ts, so the page
 * applies them to products added or edited in this session too.
 */

const isLow = (p: Product) => p.stock < p.reorderLevel;

/** Units ordered in the 30 days ending today, per product: the Best selling sort. */
const unitsSold = new Map<string, number>();
for (const order of orders) {
  const ago = daysBetween(order.date, TODAY);
  if (ago < 0 || ago >= 30) continue;
  for (const item of order.items)
    unitsSold.set(item.productId, (unitsSold.get(item.productId) ?? 0) + item.quantity);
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
  haystack: productHaystack(p),
  sold: unitsSold.get(p.id) ?? 0,
  unit: p.unit,
}));

/** Every product with what the list's search and sorts need, for the Products page. */
export async function getProductsData(): Promise<IndexedProduct[]> {
  return indexed;
}

/** Catalogue figures: the Inventory badge reads the low stock count. */
export async function getProductSummary(): Promise<ProductSummary> {
  return productSummary(indexed);
}

const PRODUCT_STATUSES = ['active', 'draft', 'archived'] as const;

/** Every product id, for prerendering the edit pages. */
export async function getProductIds(): Promise<string[]> {
  return products.map((p) => p.id);
}

/**
 * One product for the edit form, defaults filled in, or null if the id is unknown. Its
 * locations come from the inventory stock lines (src/mocks/stock.ts), the same figures as the
 * Inventory page: reserved units sit in the main warehouse, so on hand = available + reserved.
 */
export async function getProduct(id: string): Promise<ProductDetail | null> {
  const p = products.find((product) => product.id === id);
  const line = stockLineFor(id);
  if (!p || !line) return null;
  const locations = line.stockedAt.map((loc) => {
    const { onHand, committed } = line.stock[loc];
    return { name: locationName(loc), available: onHand - committed, reserved: committed, onHand };
  });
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
  const { categories, vendors } = productSummary(indexed);
  return {
    categories,
    vendors,
    statuses: [...PRODUCT_STATUSES],
    locations: (await getLocations()).map((l) => l.name),
  };
}
