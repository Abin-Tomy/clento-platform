'use client';

import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { useSession } from '@/components/session/SessionProvider';
import { Card } from '@/components/ui/Card';
import { SidePanel, useSheet } from '@/components/ui/SidePanel';
import { BOOKING_SERVICE_LABELS } from '@/lib/data/bookingRules';
import { isInForce } from '@/lib/data/contractRules';
import {
  CUSTOMER_TABS,
  CUSTOMER_TAB_LABELS,
  IN_CUSTOMER_TAB,
  bySpent,
  customerCounts,
  customerMatches,
  newCustomerDetail,
  withSessionRecords,
} from '@/lib/data/customerRules';
import { INDUSTRIES, INDUSTRY_LABELS } from '@/lib/data/industryRules';
import { formatINR } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { CustomerDetail, CustomerTab } from '@/types/customer';
import { CustomerPanel } from './CustomerPanel';
import { CustomerTable } from './CustomerTable';
import { useCustomerParts } from './useCustomerParts';

const PATH = '/customers';
/** 14-customers: six rows on the card. */
const PAGE_SIZE = 6;
const ANY = 'any';
const SALES_TABS: CustomerTab[] = ['overdue', 'low-stock'];

/** Every customer, the stored ones and this session's, with this session's orders counted in. */
export function useLiveCustomers(base: CustomerDetail[], sinceToday: string): CustomerDetail[] {
  const { baseline, changes } = useSession();
  return useMemo(() => {
    const added = changes.customers.map((c) =>
      newCustomerDetail(c, sinceToday, BOOKING_SERVICE_LABELS[c.site.service]),
    );
    // A contract created here that is in force makes its customer a contract customer.
    const contracted = new Set(
      changes.contracts.filter((c) => isInForce(c.status)).map((c) => c.customerId),
    );
    return withSessionRecords(
      [...base, ...added].map((c) => {
        // Business details corrected in this session.
        const profile = changes.customerApp[c.id]?.profile ?? c.profile;
        return {
          ...c,
          profile,
          industry: profile.industry,
          kind: contracted.has(c.id) ? ('contract' as const) : c.kind,
        };
      }),
      changes.orders,
      changes.bookings,
      baseline.today,
      (o) => ({
        id: `order-${o.id}`,
        subject: `Order #${o.id}`,
        text: `placed · ${formatINR(o.total)}`,
        href: `/orders/${o.id}`,
        when: baseline.packedAt,
      }),
    ).sort(bySpent);
  }, [
    base,
    sinceToday,
    changes.customers,
    changes.customerApp,
    changes.contracts,
    changes.orders,
    changes.bookings,
    baseline,
  ]);
}

/*
 * URL state: ?type= (all; contract, retail, overdue, low-stock), ?industry=, ?q=, ?page= (1) and
 * ?c= (the customer in the panel). Defaults stay out of the URL. Filtering happens here, in the browser, so the list
 * follows the customers added in this session and the page stays static. An unknown ?c= falls
 * back to the first row; with ?c= and no ?page=, the page holding that customer opens (links
 * from an order, and saving a new customer, land on it).
 */
export function CustomerList({
  customers,
  sinceToday,
  noDataIllustration,
}: {
  customers: CustomerDetail[];
  sinceToday: string;
  noDataIllustration: ReactNode;
}) {
  const params = useSearchParams();
  const all = useLiveCustomers(customers, sinceToday);
  const { sales } = useCustomerParts();
  // Who owes money and who runs low is for sales.
  const tabs = sales ? CUSTOMER_TABS : CUSTOMER_TABS.filter((t) => !SALES_TABS.includes(t));
  const tab = parseEnum(params.get('type') ?? undefined, tabs) ?? 'all';
  const q = parseQuery(params.get('q') ?? undefined);
  const industry = parseEnum(params.get('industry') ?? undefined, INDUSTRIES);
  const wanted = params.get('c');
  const sheet = useSheet(wanted !== null);

  const matching = all.filter(
    (r) => customerMatches(r, q) && (!industry || r.industry === industry),
  );
  const present = new Set(all.map((r) => r.industry));
  const counts = customerCounts(matching);
  const inTab = matching.filter(IN_CUSTOMER_TAB[tab]);
  const at = wanted ? inTab.findIndex((r) => r.id === wanted) : -1;
  const page =
    params.get('page') === null && at >= 0
      ? Math.floor(at / PAGE_SIZE) + 1
      : parsePage(params.get('page') ?? undefined);
  const info = paginate(inTab.length, page, PAGE_SIZE);
  const rows = pageSlice(inTab, info);
  const selected = rows.find((r) => r.id === wanted) ?? rows[0] ?? null;
  const searchParams = Object.fromEntries(params.entries());

  return (
    <>
      <Card fill as="section" aria-label="Customers" className="min-w-0 pb-[28px]">
        <FilterTabs
          param="type"
          aria-label="Customers by type"
          value={tab}
          defaultValue="all"
          items={tabs.map((t) => ({
            value: t,
            label: CUSTOMER_TAB_LABELS[t],
            count: counts[t],
          }))}
        />
        <ListToolbar
          grow
          className="mt-[14px]"
          search={
            <ListSearch
              surface="card"
              value={q}
              placeholder="Search customers"
              label="Search customers"
              className="min-w-[200px] flex-1"
            />
          }
        >
          <ListSelect
            param="industry"
            label="Industry"
            surface="card"
            value={industry ?? ANY}
            defaultValue={ANY}
            options={[
              { value: ANY, label: 'All industries' },
              ...INDUSTRIES.filter((i) => present.has(i) || i === industry).map((i) => ({
                value: i,
                label: INDUSTRY_LABELS[i],
              })),
            ]}
          />
        </ListToolbar>
        <CustomerTable
          key={hrefWith(PATH, searchParams, { c: null })}
          rows={rows}
          selectedId={selected?.id ?? null}
          onOpen={sheet.open}
          caption={`Customers, ${CUSTOMER_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}. Select a row to see it in the panel.`}
          empty={
            <ListEmptyState
              noun="customers"
              query={q}
              clearSearch={{ href: hrefWith(PATH, searchParams, { q: null, page: null, c: null }) }}
              filtered={tab !== 'all' || industry !== undefined}
              clearFilters={{ href: PATH }}
              hasData={all.length > 0}
              noData={{
                description: 'Customers appear here after their first order or booking.',
                illustration: noDataIllustration,
              }}
            />
          }
        />
        <Pagination
          className="mt-2.5 pr-[2px]"
          noun="customers"
          pathname={PATH}
          // Paging drops ?c=: the panel follows the first row of the new page.
          searchParams={{ ...searchParams, c: undefined }}
          info={info}
        />
      </Card>
      {selected && (
        <SidePanel sheet={sheet} title={selected.name}>
          <CustomerPanel customer={selected} />
        </SidePanel>
      )}
    </>
  );
}
