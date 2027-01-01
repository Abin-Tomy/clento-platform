'use client';

import { useAccount } from '@/components/session/AccountProvider';

export interface CustomerParts {
  /** Suggestions, orders, money, materials and stock requests. */
  sales: boolean;
  /** Their phone, calling them, and complaints. */
  calls: boolean;
  /** Property, cleaning tasks, team, materials and reports. */
  work: boolean;
}

/**
 * The parts of the customer pages this person's role includes (Settings, Role permissions).
 * Someone only in sales sees the sales side and nothing else, someone only on calls theirs.
 */
export function useCustomerParts(): CustomerParts {
  const { permissions } = useAccount();
  return {
    sales: permissions.includes('customer-sales'),
    calls: permissions.includes('customer-calls'),
    work: permissions.includes('customer-work'),
  };
}
