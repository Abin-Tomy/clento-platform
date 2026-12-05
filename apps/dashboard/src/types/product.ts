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
}
