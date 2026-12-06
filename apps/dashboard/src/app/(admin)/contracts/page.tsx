import type { Metadata } from 'next';
import { Plus, TrayArrowDown } from '@phosphor-icons/react/ssr';
import { ContractTable } from '@/components/contracts/ContractTable';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListSearch } from '@/components/list/ListSearch';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { getPageMeta } from '@/config/pages';
import {
  CONTRACT_STATUSES,
  CONTRACT_TAB_LABELS,
  getContractList,
  getContractSummary,
} from '@/lib/data/contracts';
import { formatINR, formatNumber } from '@/lib/format';
import { hrefWith, parseEnum, parsePage, parseQuery } from '@/lib/list';

const meta = getPageMeta('/contracts');

export const metadata: Metadata = { title: meta.title };

const PATH = '/contracts';
/** 13-contracts: six rows on the card. */
const PAGE_SIZE = 6;

/*
 * URL state: ?status= (active; renewing, draft, expired), ?q= and ?page= (1). Defaults stay out
 * of the URL. The figures above the list are for all contracts and ignore the search.
 */
export default async function ContractsPage({ searchParams }: PageProps<'/contracts'>) {
  const params = await searchParams;
  const status = parseEnum(params.status, CONTRACT_STATUSES) ?? 'active';
  const q = parseQuery(params.q);
  const [summary, list] = await Promise.all([
    getContractSummary(),
    getContractList({ status, q, page: parsePage(params.page), pageSize: PAGE_SIZE }),
  ]);
  const { info } = list;

  const empty = (
    <EmptyState
      as="h3"
      title={q ? 'No contracts match your search' : 'No contracts here'}
      description={
        q
          ? `Nothing matches "${q}" in this tab. Check the spelling or clear the search.`
          : 'No contracts in this tab.'
      }
      action={
        q ? (
          <Button
            href={hrefWith(PATH, params, { q: null, page: null })}
            variant="secondary"
            size="sm"
          >
            Clear search
          </Button>
        ) : undefined
      }
    />
  );

  const renewing = summary.counts.renewing;
  return (
    <>
      <PageHeader
        breadcrumb={meta.breadcrumb}
        title={meta.title}
        subtitle={meta.subtitle}
        spacing="tight"
        actions={
          <>
            {/* TODO(export): download the contracts as CSV. */}
            <Button variant="secondary" icon={TrayArrowDown}>
              Export
            </Button>
            {/* TODO(contracts): the new contract form. */}
            <Button>
              <Plus size={16} weight="bold" aria-hidden />
              New contract
            </Button>
          </>
        }
      />

      {/* 13: four 87px figure cards 23px apart at y 140, the list 12px below. */}
      <section
        aria-label="Contract figures"
        className="mt-[11px] grid grid-cols-2 gap-[23px] lg:grid-cols-4"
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
          value={formatNumber(renewing)}
          footnote={`${formatINR(summary.renewingValue, { compact: true })} at stake`}
        />
        <StatCard
          shape="kpi"
          label="Expired, not renewed"
          value={formatNumber(summary.counts.expired)}
          footnote="Follow up"
        />
      </section>

      <Card as="section" aria-label="Contracts" className="mt-3 pb-[28px]">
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
                count: list.counts[s],
              }))}
            />
          }
        >
          <ListSearch
            surface="card"
            value={q}
            placeholder="Search contract, customer or scope"
            label="Search contracts"
            className="w-[260px]"
          />
        </ListToolbar>
        <ContractTable
          rows={list.rows}
          caption={`Contracts, ${CONTRACT_TAB_LABELS[status]}, page ${info.page} of ${info.pageCount}`}
          empty={empty}
        />
        <Pagination
          className="mt-2.5 pr-[2px]"
          noun="contracts"
          pathname={PATH}
          searchParams={params}
          info={info}
        />
      </Card>
    </>
  );
}
