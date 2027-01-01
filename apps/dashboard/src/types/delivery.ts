/** Who brings the goods. */
export interface DeliveryPerson {
  name: string;
  phone: string;
  /** Number plate; '' when not known. */
  vehicle: string;
}

/** expected: ordered, nobody has set off yet. */
export type DeliveryStatus = 'expected' | 'on-the-way' | 'delivered';
export type DeliveryTab = 'all' | DeliveryStatus;

/** Goods coming in: from a vendor to a warehouse, or from the warehouse to one of the stores. */
export interface Delivery {
  /** The purchase order or stock request it is for: "PO-2041", "SR-206". */
  id: string;
  kind: 'vendor' | 'store';
  from: string;
  to: string;
  status: DeliveryStatus;
  /** Delivered, expected or sent: YYYY-MM-DD, or with a time. */
  at: string;
  /** Who the person drives for: a carrier, the vendor, or Clento. '' until it is known. */
  company: string;
  trackingNo: string;
  /** null: nobody yet. */
  person: DeliveryPerson | null;
  lines: { productId: string; name: string; quantity: number }[];
  /** The order or request itself. */
  href: string;
}
