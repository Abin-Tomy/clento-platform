import type { PageInfo } from './list';
import type { LocationId, StockLocation } from './inventory';

/** A manufacturer Clento buys stock from. Products name theirs as `vendor`. */
export interface Supplier {
  id: string;
  name: string;
  area: string;
  contact: string;
  phone: string;
}

export type ReceiptStatus = 'draft' | 'received';

/** Units of one product on a receipt. */
export interface ReceiptLine {
  productId: string;
  quantity: number;
}

/** A goods received note as stored (src/mocks/receipts.ts). */
export interface ReceiptRecord {
  /** "GRN-1012". */
  id: string;
  supplierId: string;
  /** ISO date the goods arrived (or are expected, for a draft). */
  date: string;
  /** The supplier's invoice or delivery challan number. */
  reference: string;
  location: LocationId;
  /** Team member id; null while the receipt is a draft. */
  receivedBy: string | null;
  status: ReceiptStatus;
  lines: ReceiptLine[];
}

/** A receipt as screens show it: names resolved. */
export interface GoodsReceipt extends Omit<ReceiptRecord, 'receivedBy'> {
  supplierName: string;
  /** Who received it; null while the receipt is a draft. */
  receivedBy: string | null;
  /** Sum of the line quantities. */
  units: number;
}

/** A product a receipt line can name: the items Inventory lists. */
export interface ReceiptProduct {
  id: string;
  name: string;
  sku: string;
  unit: string;
  /** The supplier that makes it. */
  supplierId: string;
}

export type ReceiptTab = 'all' | ReceiptStatus;

export interface GoodsReceivedData {
  receipts: GoodsReceipt[];
  suppliers: Supplier[];
  products: ReceiptProduct[];
  locations: StockLocation[];
  /** The mock clock's date: the default date of a new receipt. */
  today: string;
}

export interface ReceiptListResult {
  rows: GoodsReceipt[];
  info: PageInfo;
  counts: Record<ReceiptTab, number>;
}
