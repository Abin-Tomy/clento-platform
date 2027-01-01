import type { DeliveryPerson } from './delivery';

/*
 * Stock requests: a store or a customer asks Clento for stock, and Clento sends it or says no.
 * Clento never asks them (the client's rule, Jan 2027).
 */

export type RequestStatus = 'waiting' | 'sent' | 'declined';
export type RequestTab = 'all' | RequestStatus;

export interface RequestLine {
  productId: string;
  name: string;
  /** What they had when they asked. */
  left: number;
  /** Units asked for. */
  quantity: number;
  /** Units sent; 0: not sent. null until it is answered. */
  sent: number | null;
}

export interface StockRequest {
  /** "SR-205". */
  id: string;
  from: 'store' | 'customer';
  /** The store or customer. */
  sourceId: string;
  sourceName: string;
  /** Local date and time: YYYY-MM-DDTHH:MM. */
  at: string;
  askedBy: string;
  /** In their words; '' for none. */
  note: string;
  status: RequestStatus;
  lines: RequestLine[];
  answeredAt: string | null;
  answeredBy: string | null;
  /** Why it was declined. */
  reason: string;
  /** Customers: the order it was sent with. */
  orderId: number | null;
  /** Stores: who takes it there, and when it arrived (null: still on the way). */
  person: DeliveryPerson | null;
  deliveredAt: string | null;
}

/** As the mocks keep it: names come from the catalogue, stores and customers. */
export interface StockRequestRecord
  extends
    Omit<
      StockRequest,
      | 'sourceName'
      | 'lines'
      | 'answeredAt'
      | 'answeredBy'
      | 'reason'
      | 'orderId'
      | 'person'
      | 'deliveredAt'
    >,
    Partial<
      Pick<
        StockRequest,
        'answeredAt' | 'answeredBy' | 'reason' | 'orderId' | 'person' | 'deliveredAt'
      >
    > {
  /** left is left out for a waiting customer: it is today's count from their app. */
  lines: { productId: string; left?: number; quantity: number; sent?: number }[];
}
