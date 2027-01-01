import type { LocationId } from './inventory';
import type { GoodsReceivedData, Supplier } from './receipt';

/** A vendor (supplier) with everything the Vendors page shows about them. */
export interface Vendor extends Supplier {
  email: string;
  address: string;
  /** 15 characters; '' while not given. */
  gstin: string;
  /** Days after the invoice, e.g. 30. 0: paid on delivery. */
  paymentDays: number;
  /** Usual days from order to delivery. */
  leadDays: number;
  /** ISO date of the first order. */
  since: string;
  /** What they mainly supply, one line. */
  supplies: string;
  notes?: string;
}

/** The vendor form's fields as typed. */
export type VendorDraft = Record<
  | 'name'
  | 'area'
  | 'contact'
  | 'phone'
  | 'email'
  | 'address'
  | 'gstin'
  | 'supplies'
  | 'paymentDays'
  | 'leadDays'
  | 'notes',
  string
>;

/** A product a vendor provides, with today's prices. */
export interface VendorProduct {
  id: string;
  vendorId: string;
  name: string;
  sku: string;
  unit: string;
  image: string;
  category: string;
  /** Rupees Clento pays the vendor per unit. */
  cost: number | null;
  /** Rupees the customer pays per unit. */
  price: number;
}

/**
 * ordered: sent to the vendor. confirmed: they accepted it. in-transit: on its way.
 * received: counted into stock (its goods receipt is received). cancelled: called off.
 */
export type PurchaseStatus = 'ordered' | 'confirmed' | 'in-transit' | 'received' | 'cancelled';

export interface PurchaseLine {
  productId: string;
  quantity: number;
  /** Rupees per unit agreed on this order. */
  cost: number;
}

/** One step of a delivery's way to the warehouse. */
export interface TrackingEvent {
  /** Local date and time: YYYY-MM-DDTHH:MM. */
  at: string;
  title: string;
  /** Where, e.g. "Jeedimetla". */
  place?: string;
}

/** How the goods travel. Empty until the vendor hands them over. */
export interface Transit {
  carrier: string;
  /** The carrier's tracking (LR) number. */
  trackingNo: string;
  /** Who brings the goods; '' while not known. */
  driver: string;
  vehicle: string;
  /** The delivery person's phone, or the carrier's. */
  phone: string;
}

/** An order Clento places with a vendor to restock its inventory. */
export interface PurchaseOrder {
  /** "PO-2041". */
  id: string;
  vendorId: string;
  orderedOn: string;
  expectedOn: string;
  location: LocationId;
  status: PurchaseStatus;
  lines: PurchaseLine[];
  transit: Transit | null;
  /** Oldest first. */
  events: TrackingEvent[];
  /** The goods receipt of this delivery, once there is one. */
  receiptId: string | null;
}

export type PurchaseTab = 'all' | 'open' | 'in-transit' | 'received' | 'cancelled';

/** A bill added on a vendor's page. It lives in this tab only. */
export interface VendorBill {
  id: string;
  vendorId: string;
  fileName: string;
  /** Bytes. */
  size: number;
  /** ISO date. */
  addedOn: string;
  /** Object URL of the PDF. */
  url: string;
}

/** One line of a vendor's purchase history: an order, a delivery, or both. */
export interface PurchaseHistoryRow {
  id: string;
  date: string;
  orderId: string | null;
  receiptId: string | null;
  units: number;
  /** Rupees at cost. */
  amount: number;
  status: PurchaseStatus;
  /** What it was, e.g. "Phenyl 5 L, Glass cleaner 500 ml". */
  items: string;
}

/** A supply contract with a vendor. Its status follows from the dates (purchaseRules.ts). */
export interface VendorContract {
  /** "VC-103". */
  id: string;
  vendorId: string;
  title: string;
  /** ISO dates, both included. */
  start: string;
  end: string;
  /** For Clento, and for the vendor. */
  signedBy: string;
  vendorSignedBy: string;
  paymentDays: number;
  leadDays: number;
  /** Rupees an order must come to. */
  minimumOrder: number;
  /** Off the vendor's price list. */
  discountPercent: number;
  /** Days of notice to end it early. */
  noticeDays: number;
  productIds: string[];
  /** What else was agreed, one line each. */
  terms: string[];
}

export type VendorContractStatus = 'upcoming' | 'active' | 'ending' | 'ended';

/** What the Vendors pages and Inventory's incoming orders need from the server. */
export interface VendorsData extends GoodsReceivedData {
  vendors: Vendor[];
  vendorProducts: VendorProduct[];
  orders: PurchaseOrder[];
  /** Newest first. */
  contracts: VendorContract[];
}
