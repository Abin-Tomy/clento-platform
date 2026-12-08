import type { Metadata } from 'next';
import { ArrowUpRight, Plus } from '@phosphor-icons/react/ssr';
import { CustomerPanel } from '@/components/customers/CustomerPanel';
import { CustomerTable } from '@/components/customers/CustomerTable';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListFilterButton } from '@/components/list/ListFilterButton';
import { ListSearch } from '@/components/list/ListSearch';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { CUSTOMER_TABS, CUSTOMER_TAB_LABELS, getCustomers } from '@/lib/data/customers';
import { firstParam, hrefWith, parseEnum, parsePage, parseQuery } from '@/lib/list';

const meta = getPageMeta('/customers');

export const metadata: Metadata = { title: meta.title };

const PATH = '/customers';
/** 14-customers: six rows on the card. */
const PAGE_SIZE = 6;

/*
 * URL state: ?type= (all; contract, retail, overdue), ?q=, ?page= (1) and ?c= (the customer in
 * the panel). Defaults stay out of the URL. An unknown ?c= falls back to the first row; with ?c=
 * and no ?page=, the page holding that customer opens (links from an order land on it).
 */
export default async function CustomersPage({ searchParams }: PageProps<'/customers'>) {
  const params = await searchParams;
  const tab = parseEnum(params.type, CUSTOMER_TABS) ?? 'all';
  const list = await getCustomers({
    tab,
    q: parseQuery(params.q),
    page: parsePage(params.page),
    pageSize: PAGE_SIZE,
    selected: firstParam(params.c) ?? null,
    pageGiven: firstParam(params.page) !== undefined,
  });
  const { info } = list;
  const q = parseQuery(params.q);

  const empty = (
    <ListEmptyState
      noun="customers"
      query={q}
      clearSearch={{ href: hrefWith(PATH, params, { q: null, page: null, c: null }) }}
      filtered={tab !== 'all'}
      clearFilters={{ href: hrefWith(PATH, {}, {}) }}
      hasData={list.total > 0}
      noData={{
        description: 'Customers appear here after their first order or booking.',
        illustration: <Illustration name="empty" height={96} />,
      }}
    />
  );

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          actions={
            <>
              {/* TODO(overlays): import customers from a spreadsheet. */}
              <Button variant="secondary" icon={ArrowUpRight}>
                Import
              </Button>
              {/* TODO(customers): the add customer form. */}
              <Button>
                <Plus size={16} weight="bold" aria-hidden />
                Add customer
              </Button>
            </>
          }
        />
      }
    >
      {/* 14 at 1440, rail closed: 826px list and 449px panel, 23px apart, from y 140. */}
      <div className="@container mt-[3px] flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] gap-[23px] @min-[960px]:grid-cols-[minmax(0,826fr)_minmax(0,449fr)] @min-[960px]:grid-rows-[minmax(0,1fr)]">
          <Card fill as="section" aria-label="Customers" className="min-w-0 pb-[28px]">
            <FilterTabs
              param="type"
              aria-label="Customers by type"
              value={tab}
              defaultValue="all"
              items={CUSTOMER_TABS.map((t) => ({
                value: t,
                label: CUSTOMER_TAB_LABELS[t],
                count: list.counts[t],
              }))}
            />
            <ListToolbar grow className="mt-[14px]">
              <ListSearch
                surface="card"
                value={q}
                placeholder="Search customers"
                label="Search customers"
                className="min-w-[200px] flex-1"
              />
              {/* TODO(overlays): open the filters panel (area, spend, joined). */}
              <ListFilterButton surface="card" label="Filters" />
            </ListToolbar>
            <CustomerTable
              key={hrefWith(PATH, params, { c: null })}
              rows={list.rows}
              selectedId={list.selected?.id ?? null}
              caption={`Customers, ${CUSTOMER_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}. Select a row to see it in the panel.`}
              empty={empty}
            />
            <Pagination
              className="mt-2.5 pr-[2px]"
              noun="customers"
              pathname={PATH}
              // Paging drops ?c=: the panel follows the first row of the new page.
              searchParams={{ ...params, c: undefined }}
              info={info}
            />
          </Card>
          {list.selected && <CustomerPanel customer={list.selected} />}
        </div>
      </div>
    </PageFrame>
  );
}
