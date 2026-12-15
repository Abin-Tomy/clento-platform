import type { PageInfo } from './list';

/** As stored: status is worked out from the dates (see src/lib/data/contracts.ts). */
export interface ContractRecord {
  /** Display id, e.g. "CT-118". */
  id: string;
  customerId: string;
  /** The customer's sites this contract covers (a site group). */
  siteIds: string[];
  /** ISO dates, inclusive. */
  start: string;
  end: string;
  /** A contract ending soon that is already renewed stays Active. */
  renewed?: boolean;
}

/**
 * active: running. renewing: ends within 30 days of today and not renewed. expired: ended before
 * today. draft: starts after today.
 */
export type ContractStatus = 'active' | 'renewing' | 'expired' | 'draft';

export interface ContractRow {
  id: string;
  customerId: string;
  customerName: string;
  scope: string;
  start: string;
  end: string;
  status: ContractStatus;
  /** Rupees per month. */
  monthly: number;
  /** Sites covered on daily housekeeping. */
  dailySites: number;
}

export interface ContractListQuery {
  status: ContractStatus;
  q: string;
  page: number;
  pageSize: number;
}

export interface ContractSummary {
  total: number;
  counts: Record<ContractStatus, number>;
  /** Sites on daily housekeeping under active contracts. */
  activeDailySites: number;
  /** Monthly value of active and renewing contracts. */
  monthlyRecurring: number;
  /** Monthly value of contracts renewing in 30 days. */
  renewingValue: number;
}

export interface ContractList {
  rows: ContractRow[];
  info: PageInfo;
  counts: Record<ContractStatus, number>;
}
