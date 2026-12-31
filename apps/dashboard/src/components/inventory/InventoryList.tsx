'use client';

import { useSearchParams } from 'next/navigation';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { Card } from '@/components/ui/Card';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { cn } from '@/lib/cn';
import { isLow, stockAt, type StockTotals } from '@/lib/data/rules';
import { formatNumber } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import { FOCUS_RING } from '@/lib/ui';
import type { InventoryTab, LocationId, StockLine, StockLocation } from '@/types/inventory';
import type { ReactNode } from 'react';
import type { AdjustTarget } from './InventoryView';

const PATH = '/inventory';
/** 11-inventory: six rows on the card. */
const PAGE_SIZE = 6;
const TABS: readonly InventoryTab[] = ['all', 'main', 'hitec', 'low-stock'];

/** Most urgent first: available against reorder level. Products with no reorder level last. */
export function sortByUrgency(lines: StockLine[]): StockLine[] {
  const ratio = (l: StockLine) =>
    l.reorderLevel > 0 ? stockAt(l, 'all').available / l.reorderLevel : Infinity;
  return [...lines].sort((a, b) => ratio(a) - ratio(b) || a.name.localeCompare(b.name));
}

interface Row {
  line: StockLine;
  figures: StockTotals;
  low: boolean;
}

/** The level bar is full at four times the reorder level. */
const LEVEL_SPAN = 4;

export interface InventoryListProps {
  lines: StockLine[];
  locations: StockLocation[];
  selected: AdjustTarget | null;
  onSelect: (target: AdjustTarget, focus?: boolean) => void;
  /** The no stock lines at all illustration, rendered by the server page. */
  noDataIllustration: ReactNode;
}

/*
 * URL state: ?location= (all; main, hitec or low-stock), ?q= and ?page= (1). Defaults stay out
 * of the URL. Filtering happens here, in the browser, over the 32 stock lines, so the page can
 * stay static and the rows follow this session's changes.
 */
export function InventoryList({
  lines,
  locations,
  selected,
  onSelect,
  noDataIllustration,
}: InventoryListProps) {
  const params = useSearchParams();
  const tab = parseEnum(params.get('location') ?? undefined, TABS) ?? 'all';
  const q = parseQuery(params.get('q') ?? undefined);
  const where: LocationId | 'all' = tab === 'main' || tab === 'hitec' ? tab : 'all';
  const adjustAt: LocationId = where === 'all' ? 'main' : where;

  const needle = q.toLowerCase();
  const matching = sortByUrgency(lines).filter(
    (l) =>
      needle === '' ||
      [l.name, l.sku, l.vendor].some((text) => text.toLowerCase().includes(needle)),
  );
  const lowCount = matching.filter(isLow).length;
  const inTab = matching.filter((l) =>
    tab === 'low-stock' ? isLow(l) : where === 'all' ? true : l.stockedAt.includes(where),
  );
  const info = paginate(inTab.length, parsePage(params.get('page') ?? undefined), PAGE_SIZE);
  const rows: Row[] = pageSlice(inTab, info).map((line) => ({
    line,
    figures: stockAt(line, where),
    low: isLow(line),
  }));
  const searchParams = Object.fromEntries(params.entries());
  const locationName = (id: LocationId) => locations.find((l) => l.id === id)?.short ?? id;

  const columns: DataTableColumn<Row>[] = [
    {
      key: 'product',
      header: 'Product',
      render: ({ line }) => <span className="font-semibold whitespace-nowrap">{line.name}</span>,
    },
    {
      key: 'sku',
      hideBelow: 680,
      phone: 'plain',
      header: 'SKU',
      width: '13%',
      render: ({ line }) => <span className="whitespace-nowrap">{line.sku}</span>,
    },
    {
      key: 'vendor',
      hideBelow: 840,
      phone: 'plain',
      header: 'Vendor',
      width: '17%',
      render: ({ line }) => <span className="whitespace-nowrap">{line.vendor}</span>,
    },
    {
      key: 'onHand',
      phone: 'field',
      header: 'On hand',
      width: '9%',
      numeric: true,
      render: ({ figures }) => formatNumber(figures.onHand),
    },
    {
      key: 'committed',
      phone: 'field',
      header: 'Committed',
      width: '11%',
      numeric: true,
      render: ({ figures }) => formatNumber(figures.committed),
    },
    {
      key: 'available',
      phone: 'field',
      header: 'Available',
      width: '10%',
      numeric: true,
      render: ({ figures }) => <span className="font-bold">{formatNumber(figures.available)}</span>,
    },
    {
      key: 'level',
      phone: 'hide',
      header: 'Level',
      width: '12%',
      render: ({ line, low }) => {
        const total = stockAt(line, 'all').available;
        const span = line.reorderLevel * LEVEL_SPAN;
        return (
          <ProgressBar
            value={span > 0 ? (total / span) * 100 : total > 0 ? 100 : 0}
            tone={low ? 'muted' : 'ink'}
            aria-label={
              line.reorderLevel > 0
                ? `${formatNumber(total)} available, reorder level ${formatNumber(line.reorderLevel)}${low ? ', low' : ''}`
                : `${formatNumber(total)} available, no reorder level`
            }
            variant="level"
          />
        );
      },
    },
    {
      key: 'adjust',
      phone: 'aside',
      // The relative wrapper keeps the hidden label inside the table's scroll area.
      header: (
        <span className="relative">
          <span className="sr-only">Adjust</span>
        </span>
      ),
      width: '9%',
      align: 'right',
      render: ({ line }) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onSelect({ productId: line.productId, location: adjustAt }, true);
          }}
          aria-label={`Adjust ${line.name}, ${locationName(adjustAt)}`}
          className={cn(
            'h-[30px] rounded-full bg-mist px-3 text-[13px] font-semibold hover:bg-mist-strong phone:px-4 touch:h-11',
            FOCUS_RING,
          )}
        >
          Adjust
        </button>
      ),
    },
  ];

  return (
    <Card fill as="section" aria-label="Stock by product" className="min-w-0 pb-[28px]">
      <ListToolbar
        className="-mt-[3px]"
        start={
          <FilterTabs
            param="location"
            aria-label="Stock by location"
            value={tab}
            defaultValue="all"
            items={[
              { value: 'all', label: 'All locations' },
              ...locations.map((l) => ({ value: l.id, label: l.short })),
              { value: 'low-stock', label: 'Low stock', count: lowCount },
            ]}
          />
        }
        search={
          <ListSearch
            surface="card"
            value={q}
            placeholder="Search product, SKU or vendor"
            label="Search inventory"
            className="w-[260px] phone:w-full"
          />
        }
      />
      <DataTable
        fill
        className="mt-[13px]"
        columns={columns}
        rows={rows}
        rowSize="comfortable"
        tightBelow={880}
        getRowId={({ line }) => line.productId}
        caption={`Stock by product, ${tab === 'low-stock' ? 'low stock' : where === 'all' ? 'all locations' : locationName(where)}, page ${info.page} of ${info.pageCount}. Select a row to adjust it.`}
        onRowClick={({ line }) => onSelect({ productId: line.productId, location: adjustAt })}
        empty={
          <ListEmptyState
            noun="products"
            query={q}
            clearSearch={{ href: hrefWith(PATH, searchParams, { q: null, page: null }) }}
            filtered={tab !== 'all'}
            clearFilters={{ href: PATH }}
            hasData={lines.length > 0}
            noData={{
              description: 'Stock lines show here once products are added.',
              illustration: noDataIllustration,
            }}
          />
        }
      />
      {selected && (
        <p className="sr-only" aria-live="polite">
          {`Adjusting ${lines.find((l) => l.productId === selected.productId)?.name ?? ''}, ${locationName(selected.location)}`}
        </p>
      )}
      <Pagination
        className="mt-2.5 pr-[2px]"
        noun="products"
        pathname={PATH}
        searchParams={searchParams}
        info={info}
      />
    </Card>
  );
}
