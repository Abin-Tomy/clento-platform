import type { PageInfo } from './list';

/** active: on sale. draft: not yet visible to customers. archived: withdrawn, kept for history. */
export type ProductStatus = 'active' | 'draft' | 'archived';

export interface Product {
  id: string;
  /** Stock-keeping unit, e.g. CLN-FLR-5L. Searchable on the Orders page. */
  sku: string;
  name: string;
  /** Selling unit, e.g. "Pack of 30". */
  unit: string;
  /** Price per unit in rupees. */
  price: number;
  stock: number;
  /** Stock below this level counts as low. */
  reorderLevel: number;
  /** Path under public/, e.g. /mock/products/phenyl.jpg. */
  image: string;
  status: ProductStatus;
  /** Store category, e.g. "Floor care". */
  category: string;
  /** Supplier, e.g. "Shine Chem Pvt Ltd". */
  vendor: string;
  /** Option summary shown after the unit, e.g. "3 variants" or "4 sizes". None for a single option. */
  options?: string;
}

/** Products page tabs (09-products). Low stock cuts across statuses; the others are statuses. */
export type ProductTab = 'all' | 'active' | 'draft' | 'low-stock' | 'archived';

/** best-selling: most units ordered in the last 30 days first (default). */
export type ProductSort = 'best-selling' | 'name' | 'price-desc' | 'price-asc' | 'stock-asc';

export interface ProductListQuery {
  tab: ProductTab;
  /** null: every category. */
  category: string | null;
  /** null: every vendor. */
  vendor: string | null;
  /** Free text over name, SKU and vendor. Trimmed; '' for none. */
  q: string;
  sort: ProductSort;
  /** 1-based. Clamped to the last page by the data layer. */
  page: number;
  pageSize: number;
}

/** One product, shaped for display. */
export interface ProductRow {
  id: string;
  name: string;
  sku: string;
  /** Unit and options, e.g. "Can · 3 variants". */
  detail: string;
  image: string;
  status: ProductStatus;
  stock: number;
  /** Stock below the reorder level. */
  low: boolean;
  category: string;
  vendor: string;
  /** Rupees. */
  price: number;
}

export type ProductTabCounts = Record<ProductTab, number>;

export interface ProductList {
  rows: ProductRow[];
  /** Paging over the rows matching the filters and tab. */
  info: PageInfo;
  /** Per tab for the filters, ignoring the selected tab, so the counts stay put. */
  counts: ProductTabCounts;
}

export interface ProductSummary {
  /** Every product, whatever its status. */
  total: number;
  /** Categories in use, A to Z: the Category filter's options. */
  categories: string[];
  /** Vendors in use, A to Z: the Vendor filter's options. */
  vendors: string[];
  /** Below the reorder level. Matches Overview and the Inventory badge. */
  lowStock: number;
}
