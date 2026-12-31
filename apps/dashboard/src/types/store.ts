import type { TeamRole } from './team';

/** One of Clento's physical shops. Its stock is its own: Inventory counts the warehouses only. */
export interface Store {
  id: string;
  /** "Kukatpally store". */
  name: string;
  area: string;
  address: string;
  phone: string;
  /** "10:00 am to 9:00 pm". */
  hours: string;
}

/** A product a store can sell: from the catalogue, or added by the store itself. */
export interface StoreProduct {
  id: string;
  name: string;
  /** null: the store's own product, not in the catalogue. */
  sku: string | null;
  barcode: string;
  unit: string;
  category: string;
  vendor: string;
  /** null: no photo. */
  image: string | null;
  /** Rupees. */
  price: number;
  /** Set on a store's own product: only that store has it. */
  storeId?: string;
}

/** Units of one product that came in together, with the dates printed on the pack. */
export interface StoreBatch {
  id: string;
  storeId: string;
  productId: string;
  batchNo: string;
  /** Batch (manufacturing) date, ISO. */
  madeOn: string;
  /** ISO; null for products that do not expire, e.g. a brush. */
  expiresOn: string | null;
  /** Units of this batch still in the store. */
  quantity: number;
  /** ISO date it was added to the store. */
  addedOn: string;
  addedBy: string;
}

/** Below this many units a store's product is running low. */
export interface StoreLevel {
  storeId: string;
  productId: string;
  minimum: number;
}

export type BatchState = 'fresh' | 'expiring' | 'expired';

/** One product in one store, with its batches, soonest expiry first. */
export interface StoreItem {
  product: StoreProduct;
  batches: StoreBatch[];
  /** Units that can be sold: expired batches are left out. */
  onHand: number;
  expired: number;
  minimum: number;
  low: boolean;
  /** The soonest expiry among the units that can be sold; null when none expires. */
  nextExpiry: string | null;
  expiringSoon: boolean;
  /** Units to ask for: back up to twice the minimum. 0 when it is not low. */
  suggested: number;
}

export type StoreTab = 'all' | 'low' | 'expiring' | 'expired';

export type MessageChannel = 'whatsapp' | 'email';

/** A restock suggestion sent by hand from a store's page. */
export interface StoreIntimation {
  id: string;
  storeId: string;
  /** Local date and time: YYYY-MM-DDTHH:MM. */
  at: string;
  sentBy: string;
  sentTo: string;
  channel: MessageChannel;
  items: { productId: string; name: string; onHand: number; quantity: number }[];
  message: string;
}

/** Someone a restock message can go to. */
export interface StoreContact {
  id: string;
  name: string;
  email: string;
  role: TeamRole;
  storeId: string | null;
}

export interface StoresData {
  stores: Store[];
  products: StoreProduct[];
  batches: StoreBatch[];
  levels: StoreLevel[];
  intimations: StoreIntimation[];
  contacts: StoreContact[];
  today: string;
}
