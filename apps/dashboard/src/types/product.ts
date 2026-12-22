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

  // Product edit form (10-product-edit). All optional: products without them get empty fields.
  description?: string;
  /** Rupees: the struck-through "was" price. Above price when set. */
  compareAtPrice?: number;
  /** Rupees paid to the vendor per unit. */
  cost?: number;
  /** GST in percent, e.g. 18. */
  gstRate?: number;
  hsnCode?: string;
  barcode?: string;
  tags?: string[];
  /** More photos after image (the main photo), paths under public/. */
  gallery?: string[];
  /** Who can buy it. Default: both. */
  channels?: ProductChannel[];
  /** Name of the option the variants differ by, e.g. "Size". */
  variantOption?: string;
  variants?: ProductVariant[];
  /** Available stock per location; adds up to stock. Default: all in the main warehouse. */
  locations?: ProductLocationStock[];
  /** Last saved, local date and time: YYYY-MM-DDTHH:MM. */
  updatedAt?: string;
}

/** retail: the customer app. contract: business customers on a contract. */
export type ProductChannel = 'retail' | 'contract';

export interface ProductVariant {
  id: string;
  /** Option value, e.g. "1 L". */
  value: string;
  /** Rupees. */
  price: number;
  sku: string;
  stock: number;
}

export interface ProductLocationStock {
  name: string;
  /** Available units (on hand minus units reserved by orders still to pack). */
  available: number;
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

/** One location in the edit form's inventory table. */
export interface ProductLocationRow extends ProductLocationStock {
  /** Units held for orders still to pack. */
  reserved: number;
  /** available + reserved. */
  onHand: number;
}

/** Everything the edit form shows for one product, defaults filled in. */
export interface ProductDetail {
  id: string;
  name: string;
  description: string;
  status: ProductStatus;
  price: number;
  compareAtPrice: number | null;
  cost: number | null;
  gstRate: number | null;
  hsnCode: string;
  sku: string;
  barcode: string;
  reorderLevel: number;
  category: string;
  vendor: string;
  tags: string[];
  /** Main photo first. */
  images: string[];
  channels: ProductChannel[];
  variantOption: string;
  variants: ProductVariant[];
  locations: ProductLocationRow[];
  updatedAt: string | null;
}

/** A product added or edited in this session. Its stock lives in the stock lines, not here. */
export interface SavedProduct extends ProductDetail {
  /** Added here, so it has no stored record. */
  isNew: boolean;
}

/** One product with what the list's search and Best selling sort need. */
export interface IndexedProduct {
  row: ProductRow;
  /** Lower-case text the search matches: name, SKU and vendor. */
  haystack: string;
  /** Units ordered in the last 30 days. */
  sold: number;
  /** Selling unit, e.g. "Can". */
  unit: string;
}

/** Choices for the form's suggestion lists, from the products that exist. */
export interface ProductFormOptions {
  categories: string[];
  vendors: string[];
  statuses: ProductStatus[];
  /** Location names, for a new product's inventory table. */
  locations: string[];
}
