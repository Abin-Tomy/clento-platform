import type { MediaItem } from '@/components/form/MediaUploader';
import { isSku, parseAmount, parseCount } from '@/lib/validate';
import type { StockAdjustment, StockLine, StockLocation } from '@/types/inventory';
import type {
  ProductDetail,
  ProductLocationRow,
  ProductStatus,
  SavedProduct,
} from '@/types/product';

/*
 * The product form's state and rules, kept apart from its layout. Inputs hold text exactly as
 * typed; numbers are parsed only when validating or saving.
 */

export interface VariantDraft {
  id: string;
  value: string;
  price: string;
  sku: string;
  stock: string;
}

export interface LocationDraft {
  name: string;
  available: string;
  /** Units held for orders still to pack (not editable). */
  reserved: number;
}

export interface ProductFormValues {
  name: string;
  description: string;
  status: ProductStatus;
  price: string;
  compareAtPrice: string;
  cost: string;
  gstRate: string;
  hsnCode: string;
  sku: string;
  barcode: string;
  reorderLevel: string;
  category: string;
  vendor: string;
  /** Comma-separated. */
  tags: string;
  images: MediaItem[];
  variantOption: string;
  variants: VariantDraft[];
  locations: LocationDraft[];
}

/** Field key to error message. Keys match the data-field attribute on each control. */
export type FormErrors = Record<string, string>;

const text = (n: number | null) => (n === null ? '' : String(n));
const fileName = (path: string) => path.split('/').pop() ?? path;

/** Values for an existing product, or an empty new product when detail is null. */
export function initialValues(
  detail: ProductDetail | null,
  locationNames: string[],
): ProductFormValues {
  if (!detail)
    return {
      name: '',
      description: '',
      status: 'draft',
      price: '',
      compareAtPrice: '',
      cost: '',
      gstRate: '',
      hsnCode: '',
      sku: '',
      barcode: '',
      reorderLevel: '',
      category: '',
      vendor: '',
      tags: '',
      images: [],
      variantOption: '',
      variants: [],
      locations: locationNames.slice(0, 1).map((name) => ({ name, available: '', reserved: 0 })),
    };
  return {
    name: detail.name,
    description: detail.description,
    status: detail.status,
    price: String(detail.price),
    compareAtPrice: text(detail.compareAtPrice),
    cost: text(detail.cost),
    gstRate: text(detail.gstRate),
    hsnCode: detail.hsnCode,
    sku: detail.sku,
    barcode: detail.barcode,
    reorderLevel: String(detail.reorderLevel),
    category: detail.category,
    vendor: detail.vendor,
    tags: detail.tags.join(', '),
    images: detail.images.map((src, i) => ({ id: `saved-${i}-${src}`, src, name: fileName(src) })),
    variantOption: detail.variantOption,
    variants: detail.variants.map((v) => ({
      id: v.id,
      value: v.value,
      price: String(v.price),
      sku: v.sku,
      stock: String(v.stock),
    })),
    locations: detail.locations.map((l) => ({
      name: l.name,
      available: String(l.available),
      reserved: l.reserved,
    })),
  };
}

/** A comparable copy: images by URL, so a picked file and its preview count as one change. */
export function snapshot(values: ProductFormValues): string {
  return JSON.stringify({ ...values, images: values.images.map((i) => i.src) });
}

const PRICE = 'Enter a price above ₹0.';
const COUNT = 'Enter a whole number of 0 or more.';
const OPTIONAL_AMOUNT = 'Enter an amount, or leave it empty.';
const SKU_FORMAT = 'Use letters, digits and dashes only, like CLN-FLR-5L.';

const positive = (value: string) => {
  const n = parseAmount(value);
  return n !== null && n > 0;
};

/** A product's units per location that stocks it, from its live stock line. */
export function locationRows(
  line: StockLine | undefined,
  locations: StockLocation[],
): ProductLocationRow[] {
  if (!line) return [];
  return locations
    .filter((l) => line.stockedAt.includes(l.id))
    .map(({ id, name }) => {
      const { onHand, committed } = line.stock[id];
      return { name, available: onHand - committed, reserved: committed, onHand };
    });
}

/** The values as a product, once they are valid. Channels are not on the form. */
export function toProduct(
  values: ProductFormValues,
  before: ProductDetail | null,
  { id, updatedAt }: { id: string; updatedAt: string },
): Omit<SavedProduct, 'isNew'> {
  return {
    id,
    name: values.name.trim(),
    description: values.description.trim(),
    status: values.status,
    price: parseAmount(values.price) ?? 0,
    compareAtPrice: parseAmount(values.compareAtPrice),
    cost: parseAmount(values.cost),
    gstRate: parseAmount(values.gstRate),
    hsnCode: values.hsnCode.trim(),
    sku: values.sku.trim(),
    barcode: values.barcode.trim(),
    reorderLevel: parseCount(values.reorderLevel) ?? 0,
    category: values.category.trim(),
    vendor: values.vendor.trim(),
    tags: values.tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean),
    images: values.images.map((i) => i.src),
    channels: before?.channels ?? ['retail', 'contract'],
    variantOption: values.variantOption,
    variants: values.variants.map((v) => ({
      id: v.id,
      value: v.value.trim(),
      price: parseAmount(v.price) ?? 0,
      sku: v.sku.trim(),
      stock: parseCount(v.stock) ?? 0,
    })),
    // Stock lives in the stock lines: see stockChanges.
    locations: [],
    updatedAt,
  };
}

/** The available units typed against the live ones, as count corrections. */
export function stockChanges(
  values: ProductFormValues,
  productId: string,
  line: StockLine | undefined,
  locations: StockLocation[],
): StockAdjustment[] {
  return values.locations.flatMap((row) => {
    const location = locations.find((l) => l.name === row.name)?.id;
    if (!location) return [];
    const now = line ? line.stock[location].onHand - line.stock[location].committed : 0;
    const change = (parseCount(row.available) ?? 0) - now;
    return change === 0 ? [] : [{ productId, location, change, reason: 'count' as const }];
  });
}

/**
 * Every problem with the values, keyed by field. Empty when the form can be saved. skuOwner
 * names the other product that already has a SKU.
 */
export function validate(
  values: ProductFormValues,
  skuOwner: (sku: string) => string | undefined,
): FormErrors {
  const errors: FormErrors = {};
  if (!values.name.trim()) errors.name = 'Enter a product name.';

  if (!positive(values.price)) errors.price = PRICE;
  if (values.compareAtPrice.trim()) {
    const compare = parseAmount(values.compareAtPrice);
    const price = parseAmount(values.price);
    if (compare === null) errors.compareAtPrice = OPTIONAL_AMOUNT;
    else if (price !== null && compare <= price)
      errors.compareAtPrice = 'Must be above the price, or leave it empty.';
  }
  if (values.cost.trim() && parseAmount(values.cost) === null) errors.cost = OPTIONAL_AMOUNT;
  if (values.gstRate.trim()) {
    const rate = parseAmount(values.gstRate);
    if (rate === null || rate > 100)
      errors.gstRate = 'Enter a rate from 0 to 100, or leave it empty.';
  }

  if (!values.sku.trim()) errors.sku = 'Enter a SKU.';
  else if (!isSku(values.sku)) errors.sku = SKU_FORMAT;
  else {
    const owner = skuOwner(values.sku.trim());
    if (owner) errors.sku = `${owner} already has this SKU.`;
  }
  if (parseCount(values.reorderLevel) === null) errors.reorderLevel = COUNT;
  values.locations.forEach((loc, i) => {
    if (parseCount(loc.available) === null) errors[`location-${i}`] = COUNT;
  });

  for (const v of values.variants) {
    if (!v.value.trim()) errors[`variant-${v.id}-value`] = 'Enter the option value.';
    if (!positive(v.price)) errors[`variant-${v.id}-price`] = PRICE;
    if (!v.sku.trim()) errors[`variant-${v.id}-sku`] = 'Enter a SKU.';
    else if (!isSku(v.sku)) errors[`variant-${v.id}-sku`] = SKU_FORMAT;
    if (parseCount(v.stock) === null) errors[`variant-${v.id}-stock`] = COUNT;
  }
  return errors;
}

/** "26.6%" and "₹165" from price and cost text, or null when either is missing. */
export function margin(price: string, cost: string): { percent: number; profit: number } | null {
  const p = parseAmount(price);
  const c = parseAmount(cost);
  if (p === null || c === null || p <= 0) return null;
  return { percent: ((p - c) / p) * 100, profit: p - c };
}
