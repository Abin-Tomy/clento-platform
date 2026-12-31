'use client';

import type { ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { useSelectedRow } from '@/components/list/useSelectedRow';
import { useSession } from '@/components/session/SessionProvider';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { SidePanel, useSheet } from '@/components/ui/SidePanel';
import type { LiveVendors } from '@/components/vendors/useVendors';
import {
  RECEIPT_STATUS_LABELS,
  RECEIPT_TABS,
  RECEIPT_TAB_LABELS,
  inTab,
  receiptCounts,
  searchReceipts,
} from '@/lib/data/receiptRules';
import { formatDate, formatNumber } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { GoodsReceipt } from '@/types/receipt';
import { ReceiptPanel } from './ReceiptPanel';

const PATH = '/vendors';
const SECTION_HREF = '/vendors?tab=received';
/** Six rows on the card, like Customers. */
const PAGE_SIZE = 6;

const COLUMNS: DataTableColumn<GoodsReceipt>[] = [
  {
    key: 'id',
    header: 'Receipt',
    width: '12%',
    render: (r) => <span className="font-semibold whitespace-nowrap">{r.id}</span>,
  },
  {
    key: 'supplier',
    phone: 'plain',
    header: 'Vendor',
    // Vendor names may wrap to two lines so every column fits beside the panel.
    render: (r) => <span className="line-clamp-2">{r.supplierName}</span>,
  },
  {
    key: 'date',
    phone: 'plain',
    header: 'Date',
    width: '10%',
    render: (r) => <span className="whitespace-nowrap">{formatDate(r.date, 'day')}</span>,
  },
  {
    key: 'reference',
    phone: 'plain',
    header: 'Reference',
    width: '17%',
    render: (r) => <span className="whitespace-nowrap">{r.reference}</span>,
  },
  {
    key: 'items',
    phone: 'field',
    header: 'Items',
    width: '7%',
    numeric: true,
    render: (r) => formatNumber(r.lines.length),
  },
  {
    key: 'receivedBy',
    hideBelow: 740,
    phone: 'field',
    header: 'Received by',
    width: '14%',
    render: (r) =>
      r.receivedBy ? <span>{r.receivedBy}</span> : <span className="text-muted">Not yet</span>,
  },
  {
    key: 'status',
    phone: 'aside',
    header: 'Status',
    width: '12%',
    render: (r) => (
      <Chip dot variant={r.status === 'received' ? 'accent' : 'neutral'}>
        {RECEIPT_STATUS_LABELS[r.status]}
      </Chip>
    ),
  },
];

export interface ReceiptListProps {
  /** Every receipt, product and location, this session's included. */
  live: LiveVendors;
  /** The no receipts at all illustration, rendered by the server page. */
  noDataIllustration: ReactNode;
}

/*
 * Vendors' Goods received tab: stock from vendors, newest first, with the selected receipt's
 * lines in the panel. URL state next to ?tab=received: ?status= (all; draft, received), ?q=, ?page= (1) and ?r= (the receipt in the
 * panel). Defaults stay out of the URL. Filtering happens here, in the browser, so the list
 * follows the receipts recorded in this session and the page stays static. An unknown ?r= falls
 * back to the first row; with ?r= and no ?page=, the page holding that receipt opens (saving a
 * receipt lands on it).
 */
export function ReceiptList({ live, noDataIllustration }: ReceiptListProps) {
  const { receipts, productById, locationNames } = live;
  const { freshId } = useSession();
  const params = useSearchParams();
  const tab = parseEnum(params.get('status') ?? undefined, RECEIPT_TABS) ?? 'all';
  const q = parseQuery(params.get('q') ?? undefined);
  const wanted = params.get('r');
  const sheet = useSheet(wanted !== null);

  const matching = searchReceipts(receipts, q);
  const counts = receiptCounts(matching);
  const shown = inTab(matching, tab);
  const wantedIndex = wanted ? shown.findIndex((r) => r.id === wanted) : -1;
  const requestedPage =
    params.get('page') === null && wantedIndex >= 0
      ? Math.floor(wantedIndex / PAGE_SIZE) + 1
      : parsePage(params.get('page') ?? undefined);
  const info = paginate(shown.length, requestedPage, PAGE_SIZE);
  const rows = pageSlice(shown, info);
  const selected = rows.find((r) => r.id === wanted) ?? rows[0] ?? null;
  const { active, select } = useSelectedRow('r', selected?.id ?? null);
  const panelReceipt = shown.find((r) => r.id === active) ?? selected;
  const searchParams = Object.fromEntries(params.entries());

  return (
    <>
      <Card fill as="section" aria-label="Goods received" className="min-w-0 pb-[28px]">
        <FilterTabs
          param="status"
          aria-label="Receipts by status"
          value={tab}
          defaultValue="all"
          items={RECEIPT_TABS.map((t) => ({
            value: t,
            label: RECEIPT_TAB_LABELS[t],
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
              placeholder="Search receipt, vendor or reference"
              label="Search receipts"
              className="min-w-[200px] flex-1"
            />
          }
        />
        <DataTable
          fill
          className="mt-[7px]"
          columns={COLUMNS}
          rows={rows}
          rowSize="airy"
          freshId={freshId}
          getRowId={(r) => r.id}
          caption={`Goods received, ${RECEIPT_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}. Select a row to see its lines in the panel.`}
          onRowClick={(r) => {
            select(r.id);
            sheet.open();
          }}
          activeId={active}
          empty={
            <ListEmptyState
              noun="receipts"
              query={q}
              clearSearch={{ href: hrefWith(PATH, searchParams, { q: null, page: null, r: null }) }}
              filtered={tab !== 'all'}
              clearFilters={{ href: SECTION_HREF }}
              hasData={receipts.length > 0}
              noData={{
                description: 'Receipts show here once stock from a manufacturer is recorded.',
                illustration: noDataIllustration,
              }}
            />
          }
        />
        <Pagination
          className="mt-2.5 pr-[2px]"
          noun="receipts"
          pathname={PATH}
          // Paging drops ?r=: the panel follows the first row of the new page.
          searchParams={{ ...searchParams, r: undefined }}
          info={info}
        />
      </Card>
      {panelReceipt && (
        <SidePanel sheet={sheet} title={panelReceipt.id}>
          <ReceiptPanel
            receipt={panelReceipt}
            products={productById}
            locationNames={locationNames}
            onReceived={sheet.close}
          />
        </SidePanel>
      )}
    </>
  );
}
