/** contract: a business on a service contract. retail: buys through the customer app. */
export type CustomerKind = 'contract' | 'retail';

export interface Customer {
  id: string;
  /** Company or site name. */
  name: string;
  /** Hyderabad locality. */
  area: string;
  /** ISO date (YYYY-MM-DD) the customer signed up. */
  joinedOn: string;

  // Order detail (08). Optional: a customer without them shows dashes.
  kind?: CustomerKind;
  /** Billing contact. */
  email?: string;
  /** Display format, e.g. "+91 98480 12345". */
  phone?: string;
  /** Delivery address on one line. */
  address?: string;
}
