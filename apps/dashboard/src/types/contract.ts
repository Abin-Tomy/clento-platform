import type { CustomerChoice, CustomerKind } from './customer';
import type { StaffStatus } from './staff';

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
  /** The customer's sites it covers. */
  siteIds: string[];
  scope: string;
  start: string;
  end: string;
  status: ContractStatus;
  /** Rupees per month. */
  monthly: number;
  /** Sites covered on daily housekeeping. */
  dailySites: number;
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

/** One site a contract covers. */
export interface ContractSiteDetail {
  id: string;
  label: string;
  address: string;
  serviceLabel: string;
  /** Crew size. */
  staff: number;
  /** Rupees per month. */
  monthly: number;
  /** null: made in this session, so nothing is known yet. */
  status: 'active' | 'paused' | null;
}

/** The contractor: the customer the contract is with. */
export interface ContractParty {
  id: string;
  name: string;
  kind: CustomerKind | null;
  area: string;
  contactName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  gstin: string | null;
  /** ISO date they became a customer. */
  joinedOn: string | null;
}

/** Someone of Clento's staff at one of the contract's sites. */
export interface ContractPerson {
  id: string;
  name: string;
  role: string;
  status: StaffStatus;
  siteId: string;
}

/** What the contract page needs from the server; session contracts are matched in the browser. */
export interface ContractPageData {
  contracts: ContractRow[];
  /** Ids of contracts already renewed. */
  renewed: string[];
  parties: ContractParty[];
  sites: (CustomerChoice['sites'][number] & { customerId: string; status: 'active' | 'paused' })[];
  people: ContractPerson[];
  today: string;
}
