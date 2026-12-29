'use client';

import type { ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { CaretLeft, Plus } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  INVOICE_TABS,
  INVOICE_TAB_LABELS,
  inInvoiceTab,
  invoiceCounts,
  invoiceMatches,
} from '@/lib/data/invoiceRules';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { PageMeta } from '@/config/pages';
import type { Invoice } from '@/types/finance';
import { InvoiceTable } from './InvoiceTable';
import { useLiveInvoices } from './LatestInvoices';

const PATH = '/finance/invoices';
const PAGE_SIZE = 10;

export interface InvoicesViewProps {
  meta: PageMeta;
  invoices: Invoice[];
  termsDays: number;
  noDataIllustration: ReactNode;
}

/** The page with the filters in the URL (below a Suspense boundary, so the page stays static). */
export function InvoicesFromUrl(props: InvoicesViewProps) {
  return <InvoicesView {...props} search={useSearchParams().toString()} />;
}

/*
 * URL state: ?status= (all; pending, overdue, paid, draft), ?q= and ?page= (1). Defaults stay
 * out of the URL. Filtering happens here, in the browser, so the list follows the drafts written
 * and the orders created in this session.
 */
export function InvoicesView({
  meta,
  invoices,
  termsDays,
  noDataIllustration,
  search,
}: InvoicesViewProps & { search: string }) {
  const params = new URLSearchParams(search);
  const searchParams = Object.fromEntries(params.entries());
  const all = useLiveInvoices(invoices, termsDays);
  const tab = parseEnum(params.get('status') ?? undefined, INVOICE_TABS) ?? 'all';
  const q = parseQuery(params.get('q') ?? undefined);
  const matching = all.filter((i) => invoiceMatches(i, q));
  const counts = invoiceCounts(matching);
  const inTab = matching.filter((i) => inInvoiceTab(i, tab));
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
            <>
              <Button
                variant="secondary"
                href="/finance"
                aria-label="Back to Finance"
                // Phones: an arrow alone, so both buttons fit beside the title.
                className="phone:w-11 phone:px-0!"
              >
                <CaretLeft size={14} weight="bold" aria-hidden className="hidden phone:block" />
                <span className="phone:hidden">Back to Finance</span>
              </Button>
              <Button href="/finance/invoices/new">
                <Plus size={16} weight="bold" aria-hidden />
                Create invoice
              </Button>
            </>
          }
        />
      }
    >
      <Card fill as="section" aria-label="Invoices" className="mt-[3px] pb-[28px]">
        <ListToolbar
          className="-mt-[3px]"
          start={
            <FilterTabs
              param="status"
              aria-label="Invoices by status"
              value={tab}
              defaultValue="all"
              items={INVOICE_TABS.map((t) => ({
                value: t,
                label: INVOICE_TAB_LABELS[t],
                count: counts[t],
              }))}
            />
          }
          search={
            <ListSearch
              surface="card"
              value={q}
              placeholder="Search invoice or customer"
              label="Search invoices"
              className="w-[290px] phone:w-full"
            />
          }
        />
        <InvoiceTable
          layout="page"
          className="mt-[9px]"
          invoices={pageSlice(inTab, info)}
          caption={`Invoices, ${INVOICE_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}`}
          empty={
            <ListEmptyState
              noun={tab === 'draft' ? 'drafts' : 'invoices'}
              query={q}
              clearSearch={{ href: hrefWith(PATH, searchParams, { q: null, page: null }) }}
              filtered={tab !== 'all'}
              clearFilters={{ href: PATH }}
              hasData={all.length > 0}
              noData={{
                description: 'Every order gets an invoice. They show here.',
                illustration: noDataIllustration,
              }}
            />
          }
        />
        <Pagination
          className="mt-2.5 pr-[2px]"
          noun="invoices"
          pathname={PATH}
          searchParams={searchParams}
          info={info}
        />
      </Card>
    </PageFrame>
  );
}
