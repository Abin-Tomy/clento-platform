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
import { PURCHASE_CHIP } from '@/components/vendors/labels';
import type { LiveVendors } from '@/components/vendors/useVendors';
import {
  PURCHASE_TABS,
  PURCHASE_TAB_LABELS,
  inPurchaseTab,
  isLate,
  purchaseMatches,
  purchaseTotal,
  purchaseUnits,
} from '@/lib/data/purchaseRules';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { PurchaseOrder, PurchaseTab } from '@/types/vendor';
import { PurchasePanel } from './PurchasePanel';

const PAGE_SIZE = 6;

/*
 * Orders placed with vendors: status, transit and tracking. Vendors shows every order (its
 * Purchase orders tab), Inventory the ones still coming (its Incoming orders view); both are this
 * list. URL state: ?status=, ?q=, ?page= and ?o= (the order in the panel), next to the page's own
 * section param, which every link here keeps.
 */
export function PurchaseList({
  live,
  today,
  section,
  defaultTab = 'all',
  label,
  noDataIllustration,
}: {
  live: LiveVendors;
  today: string;
  /** The page and the section param this list sits under. */
  section: { path: string; param: string; value: string };
  defaultTab?: PurchaseTab;
  label: string;
  noDataIllustration: ReactNode;
}) {
  const params = useSearchParams();
  const { freshId } = useSession();
  const wanted = params.get('o');
  const sheet = useSheet(wanted !== null);
  const q = parseQuery(params.get('q') ?? undefined);

  const vendorName = (id: string) => live.vendorById.get(id)?.name ?? id;
  const nameOf = (id: string) => live.productById.get(id)?.name;
  const matching = live.orders.filter((o) => purchaseMatches(o, q, vendorName(o.vendorId), nameOf));
  // A link to one order opens the tab it is in, not an empty default tab.
  const linked = wanted ? matching.find((o) => o.id === wanted) : undefined;
  const tab =
    parseEnum(params.get('status') ?? undefined, PURCHASE_TABS) ??
    (linked && !inPurchaseTab(linked, defaultTab) ? 'all' : defaultTab);
  const shown = matching.filter((o) => inPurchaseTab(o, tab));
  const wantedIndex = wanted ? shown.findIndex((o) => o.id === wanted) : -1;
  const requestedPage =
    params.get('page') === null && wantedIndex >= 0
      ? Math.floor(wantedIndex / PAGE_SIZE) + 1
      : parsePage(params.get('page') ?? undefined);
  const info = paginate(shown.length, requestedPage, PAGE_SIZE);
  const rows = pageSlice(shown, info);
  const selected = rows.find((o) => o.id === wanted) ?? rows[0] ?? null;
  const { active, select } = useSelectedRow('o', selected?.id ?? null);
  const panelOrder = shown.find((o) => o.id === active) ?? selected;
  const searchParams = Object.fromEntries(params.entries());

  const columns: DataTableColumn<PurchaseOrder>[] = [
    {
      key: 'id',
      header: 'Order',
      width: '12%',
      render: (o) => <span className="font-semibold whitespace-nowrap">{o.id}</span>,
    },
    {
      key: 'vendor',
      phone: 'plain',
      header: 'Vendor',
      render: (o) => <span className="line-clamp-2">{vendorName(o.vendorId)}</span>,
    },
    {
      key: 'units',
      phone: 'field',
      header: 'Units',
      width: '9%',
      numeric: true,
      render: (o) => formatNumber(purchaseUnits(o.lines)),
    },
    {
      key: 'total',
      phone: 'field',
      hideBelow: 740,
      header: 'Amount',
      width: '12%',
      numeric: true,
      render: (o) => formatINR(purchaseTotal(o.lines)),
    },
    {
      key: 'tracking',
      phone: 'field',
      header: 'Tracking',
      width: '16%',
      render: (o) =>
        o.transit?.trackingNo ? (
          <span className="whitespace-nowrap">{o.transit.trackingNo}</span>
        ) : (
          <span className="text-muted">Not yet</span>
        ),
    },
    {
      key: 'expected',
      phone: 'field',
      header: 'Expected',
      width: '13%',
      render: (o) => (
        <span className="whitespace-nowrap">
          {formatDate(o.expectedOn, 'day')}
          {isLate(o, today) && <span className="block text-[11px] text-status-red">Late</span>}
        </span>
      ),
    },
    {
      key: 'status',
      phone: 'aside',
      header: 'Status',
      width: '13%',
      render: (o) => (
        <Chip dot variant={PURCHASE_CHIP[o.status].variant}>
          {PURCHASE_CHIP[o.status].label}
        </Chip>
      ),
    },
  ];

  return (
    <>
      <Card fill as="section" aria-label={label} className="min-w-0 pb-[28px]">
        <FilterTabs
          param="status"
          aria-label="Purchase orders by status"
          value={tab}
          defaultValue={defaultTab}
          items={PURCHASE_TABS.map((t) => ({
            value: t,
            label: PURCHASE_TAB_LABELS[t],
            count: matching.filter((o) => inPurchaseTab(o, t)).length,
          }))}
        />
        <ListToolbar
          grow
          className="mt-[14px]"
          search={
            <ListSearch
              surface="card"
              value={q}
              placeholder="Search order, vendor, product or tracking no."
              label="Search purchase orders"
              className="min-w-[200px] flex-1"
            />
          }
        />
        <DataTable
          fill
          className="mt-[7px]"
          columns={columns}
          rows={rows}
          rowSize="airy"
          tightBelow={880}
          freshId={freshId}
          getRowId={(o) => o.id}
          caption={`${label}, ${PURCHASE_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}. Select a row to see its tracking in the panel.`}
          onRowClick={(o) => {
            select(o.id);
            sheet.open();
          }}
          activeId={active}
          empty={
            <ListEmptyState
              noun="orders"
              query={q}
              clearSearch={{
                href: hrefWith(section.path, searchParams, { q: null, page: null, o: null }),
              }}
              filtered={tab !== 'all'}
              clearFilters={{
                href: hrefWith(
                  section.path,
                  { [section.param]: section.value },
                  { status: defaultTab === 'all' ? null : 'all' },
                ),
              }}
              hasData={live.orders.length > 0}
              noData={{
                description: 'Orders placed with vendors show here.',
                illustration: noDataIllustration,
              }}
            />
          }
        />
        <Pagination
          className="mt-2.5 pr-[2px]"
          noun="orders"
          pathname={section.path}
          searchParams={{ ...searchParams, o: undefined }}
          info={info}
        />
      </Card>
      {panelOrder && (
        <SidePanel sheet={sheet} title={panelOrder.id}>
          <PurchasePanel key={panelOrder.id} order={panelOrder} live={live} today={today} />
        </SidePanel>
      )}
    </>
  );
}
