'use client';

import { useMemo } from 'react';
import { useLiveContracts } from '@/components/contracts/ContractsView';
import { useSession } from '@/components/session/SessionProvider';
import { liveTickets } from '@/lib/data/complaintRules';
import { NO_APP_CHANGE, NO_OPERATIONS, liveTasks } from '@/lib/data/customerAppRules';
import { buildProperty } from '@/lib/data/propertyRules';
import { formatDate } from '@/lib/format';
import type { Complaint } from '@/types/complaint';
import type { ContractRow } from '@/types/contract';
import type { CustomerDetail } from '@/types/customer';
import type {
  Building,
  BusinessProfile,
  CleaningTask,
  CustomerAppChange,
  CustomerOperations,
  CustomerPageData,
} from '@/types/customerApp';
import { useLiveCustomers } from '../CustomerList';

/** A customer's page with everything done in this session in it. */
export interface LiveCustomer {
  customer: CustomerDetail;
  profile: BusinessProfile;
  email: string | null;
  phone: string | null;
  address: string | null;
  /** ISO date. */
  joinedOn: string;
  tasks: CleaningTask[];
  team: CustomerOperations['team'];
  shifts: CustomerOperations['shifts'];
  materials: CustomerOperations['materials'];
  days: CustomerOperations['days'];
  buildings: Building[];
  /** The app has sent work from this customer. False for one added in this session. */
  tracked: boolean;
  contracts: ContractRow[];
  tickets: Complaint[];
  bought: Record<string, number>;
  change: CustomerAppChange;
  /** The fixed clock. */
  clock: { today: string; now: string };
}

const NONE: never[] = [];

/** The stored customer, or one added in this session; null when there is neither. */
export function useCustomerPage(id: string, data: CustomerPageData | null): LiveCustomer | null {
  const { baseline, changes } = useSession();
  const stored = useMemo(() => (data ? [data.customer] : NONE), [data]);
  const customer = useLiveCustomers(stored, formatDate(baseline.today, 'monthYear')).find(
    (c) => c.id === id,
  );
  const contracts = useLiveContracts(data?.contracts ?? NONE);
  const change = changes.customerApp[id] ?? NO_APP_CHANGE;
  const added = changes.customers.find((c) => c.id === id);

  return useMemo(() => {
    if (!customer) return null;
    const operations = data?.operations ?? NO_OPERATIONS;
    const bought = { ...data?.bought };
    for (const o of changes.orders) {
      if (o.customerId !== id) continue;
      for (const item of o.items)
        bought[item.productId] = (bought[item.productId] ?? 0) + item.quantity;
    }
    return {
      customer,
      profile: customer.profile,
      email: data?.email ?? added?.email ?? null,
      phone: data?.phone ?? added?.phone ?? null,
      address: data?.address ?? added?.address ?? null,
      joinedOn: data?.joinedOn ?? added?.joinedOn ?? baseline.today,
      ...operations,
      tasks: liveTasks(operations.tasks, change.tasks),
      buildings: buildProperty(customer.profile, customer.sites, change.rooms),
      tracked: data !== null,
      contracts: contracts.filter((c) => c.customerId === id),
      tickets: liveTickets(data?.tickets ?? [], changes.tickets, changes.ticketChanges).filter(
        (t) => t.customerId === id,
      ),
      bought,
      change,
      clock: { today: baseline.today, now: baseline.now },
    };
  }, [id, data, customer, added, contracts, change, changes, baseline]);
}
