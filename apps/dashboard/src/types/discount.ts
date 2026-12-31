/** Set by hand (off) or by the dates and the usage limit. */
export type DiscountStatus = 'active' | 'scheduled' | 'expired' | 'off';

export interface Discount {
  id: string;
  /** Shown to the customer, e.g. "Diwali deep clean". */
  name: string;
  /** For sorting and reports, e.g. "Festival". */
  tag: string;
  /** Whole percent off, 1 to 100. */
  percentage: number;
  /** What the customer types, upper case, e.g. "DIWALI15". */
  code: string;
  /** null: the whole order. Otherwise only products of this category. */
  category: string | null;
  /** Rupees the order must reach; 0 for none. */
  minimumOrder: number;
  /** Times it can be used in all; null for no limit. */
  usageLimit: number | null;
  used: number;
  oncePerCustomer: boolean;
  /** ISO dates, inclusive. endsOn null: until it is switched off. */
  startsOn: string;
  endsOn: string | null;
  enabled: boolean;
}

export type DiscountTab = 'all' | DiscountStatus;

/** The discount form as typed. */
export interface DiscountDraft {
  name: string;
  tag: string;
  percentage: string;
  code: string;
  /** '' for the whole order. */
  category: string;
  minimumOrder: string;
  usageLimit: string;
  oncePerCustomer: boolean;
  startsOn: string;
  /** '' for no end. */
  endsOn: string;
}
