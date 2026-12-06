// Mock data. Read it only through src/lib/data, never from a page or component.
import type { ContractRecord } from '@/types/contract';

/**
 * Service contracts with contract customers, one per site group: a customer with three sites has
 * one contract for its first two sites and another for the third. Status is not stored: the data
 * layer works it out from start, end and renewed against today (4 Dec 2026). Scope and monthly
 * value follow from the sites covered.
 * Calibrated in step 12: nine contracts (every status represented) whose crews add up to no more
 * than the housekeeping headcount, so Monthly recurring stays well under services revenue.
 */
export const contracts: ContractRecord[] = [
  {
    id: 'CT-104',
    customerId: 'cus-003',
    siteIds: ['site-003-3'],
    start: '2025-12-16',
    end: '2026-12-15',
  },
  {
    id: 'CT-105',
    customerId: 'cus-004',
    siteIds: ['site-004-1'],
    start: '2026-06-01',
    end: '2027-05-31',
  },
  {
    id: 'CT-110',
    customerId: 'cus-008',
    siteIds: ['site-008-1', 'site-008-2'],
    start: '2026-01-01',
    end: '2026-12-31',
    renewed: true,
  },
  {
    id: 'CT-117',
    customerId: 'cus-013',
    siteIds: ['site-013-1'],
    start: '2025-11-15',
    end: '2026-11-14',
  },
  {
    id: 'CT-121',
    customerId: 'cus-016',
    siteIds: ['site-016-1'],
    start: '2026-12-15',
    end: '2027-12-14',
  },
  {
    id: 'CT-124',
    customerId: 'cus-018',
    siteIds: ['site-018-3'],
    start: '2025-12-21',
    end: '2026-12-20',
  },
  {
    id: 'CT-129',
    customerId: 'cus-022',
    siteIds: ['site-022-1'],
    start: '2026-06-01',
    end: '2027-05-31',
  },
  {
    id: 'CT-130',
    customerId: 'cus-023',
    siteIds: ['site-023-1', 'site-023-2'],
    start: '2026-07-01',
    end: '2027-06-30',
  },
  {
    id: 'CT-142',
    customerId: 'cus-037',
    siteIds: ['site-037-1'],
    start: '2026-07-01',
    end: '2027-06-30',
  },
];
