'use client';

import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import {
  CONTRACT_STATUSES,
  CONTRACT_TAB_LABELS,
  byEnd,
  contractCounts,
  contractMatches,
  contractSummary,
} from '@/lib/data/contractRules';
import { formatINR, formatNumber } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { PageMeta } from '@/config/pages';
import type { ContractRow } from '@/types/contract';
import { ContractTable } from './ContractTable';

const PATH = '/contracts';
/** 13-contracts: six rows on the card. */
const PAGE_SIZE = 6;

/** The stored contracts with the ones created in this session, ending soonest first. */
export function useLiveContracts(stored: ContractRow[]): ContractRow[] {
  const { changes } = useSession();
  return useMemo(
    () => (changes.contracts.length ? [...stored, ...changes.contracts].sort(byEnd) : stored),
    [stored, changes.contracts],
  );
}

/** Where the list shows one of these contracts: its tab and page. */
export function contractHref(rows: ContractRow[], contract: ContractRow): string {
  const at = [...rows]
    .sort(byEnd)
    .filter((r) => r.status === contract.status)
    .findIndex((r) => r.id === contract.id);
  const page = Math.floor(Math.max(0, at) / PAGE_SIZE) + 1;
  return hrefWith(
    PATH,
    {},
    {
      status: contract.status === 'active' ? null : contract.status,
      page: page === 1 ? null : page,
    },
  );
}

export interface ContractsViewProps {
  meta: PageMeta;
  contracts: ContractRow[];
  noDataIllustration: ReactNode;
}

/** The page with the filters in the URL (below a Suspense boundary, so the page stays static). */
export function ContractsFromUrl(props: ContractsViewProps) {
  return <ContractsView {...props} search={useSearchParams().toString()} />;
}

/*
 * URL state: ?status= (active; renewing, draft, expired), ?q= and ?page= (1). Defaults stay out
 * of the URL. The figures above the list are for all contracts and ignore the search. Filtering
 * happens here, in the browser, so the list and the figures follow the contracts created in this
 * session.
 */
export function ContractsView({
  meta,
  contracts,
  noDataIllustration,
  search,
}: ContractsViewProps & { search: string }) {
  const params = new URLSearchParams(search);
  const rows = useLiveContracts(contracts);
  const summary = useMemo(() => contractSummary(rows), [rows]);
  const searchParams = Object.fromEntries(params.entries());
  const status = parseEnum(params.get('status') ?? undefined, CONTRACT_STATUSES) ?? 'active';
  const q = parseQuery(params.get('q') ?? undefined);
  const matching = rows.filter((r) => contractMatches(r, q));
  const counts = contractCounts(matching);
  const inTab = matching.filter((r) => r.status === status);
  const info = paginate(inTab.length, parsePage(params.get('page') ?? undefined), PAGE_SIZE);

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          actions={
            <Button href="/contracts/new">
              <Plus size={16} weight="bold" aria-hidden />
              New contract
            </Button>
          }
        />
      }
      summary={
        <>
          {/* 13: four 87px figure cards 23px apart at y 140, the list 12px below. */}
          <section
            aria-label="Contract figures"
            className="mt-[11px] grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
          >
            <StatCard
              shape="kpi"
              label="Active contracts"
              value={formatNumber(summary.counts.active)}
              footnote={`${formatNumber(summary.activeDailySites)} ${summary.activeDailySites === 1 ? 'site' : 'sites'} on daily service`}
            />
            <StatCard
              shape="kpi"
              label="Monthly recurring"
              value={formatINR(summary.monthlyRecurring, { compact: true })}
              footnote="Billed on the 1st"
            />
            <StatCard
              shape="kpi"
              label="Renewing in 30 days"
              value={formatNumber(summary.counts.renewing)}
              footnote={`${formatINR(summary.renewingValue, { compact: true })} at stake`}
            />
            <StatCard
              shape="kpi"
              label="Expired, not renewed"
              value={formatNumber(summary.counts.expired)}
              footnote="Follow up"
            />
          </section>
        </>
      }
    >
      <Card fill as="section" aria-label="Contracts" className="mt-3 pb-[28px]">
        <ListToolbar
          className="-mt-[3px]"
          start={
            <FilterTabs
              param="status"
              aria-label="Contracts by status"
              value={status}
              defaultValue="active"
              items={CONTRACT_STATUSES.map((s) => ({
                value: s,
                label: CONTRACT_TAB_LABELS[s],
                count: counts[s],
              }))}
            />
          }
          search={
            <ListSearch
              surface="card"
              value={q}
              placeholder="Search contract, customer or scope"
              label="Search contracts"
              className="w-[290px] phone:w-full"
            />
          }
        />
        <ContractTable
          rows={pageSlice(inTab, info)}
          caption={`Contracts, ${CONTRACT_TAB_LABELS[status]}, page ${info.page} of ${info.pageCount}. Select a row to open the contract.`}
          empty={
            <ListEmptyState
              noun="contracts"
              query={q}
              clearSearch={{ href: hrefWith(PATH, searchParams, { q: null, page: null }) }}
              filtered={false}
              hasData={summary.total > 0}
              noData={{
                description: 'Contracts you create for recurring service show here.',
                illustration: noDataIllustration,
              }}
            />
          }
        />
        <Pagination
          className="mt-2.5 pr-[2px]"
          noun="contracts"
          pathname={PATH}
          searchParams={searchParams}
          info={info}
        />
      </Card>
    </PageFrame>
  );
}
