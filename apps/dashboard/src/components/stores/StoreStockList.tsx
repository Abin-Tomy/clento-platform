'use client';

import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { Barcode, HandArrowDown } from '@phosphor-icons/react/ssr';
import { Facts } from '@/components/detail/parts';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { useSelectedRow } from '@/components/list/useSelectedRow';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { SidePanel, useSheet } from '@/components/ui/SidePanel';
import {
  STORE_TABS,
  STORE_TAB_LABELS,
  batchState,
  inStoreTab,
  storeCounts,
  storeItemMatches,
} from '@/lib/data/storeRules';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { StoreItem } from '@/types/store';

const PAGE_SIZE = 6;

/** The batch a customer gets first: the soonest expiry that can still be sold. */
const firstBatch = (i: StoreItem, today: string) =>
  i.batches.find((b) => batchState(b, today) !== 'expired') ?? i.batches[0];

function StateChip({ item }: { item: StoreItem }) {
  if (item.onHand === 0)
    return (
      <Chip dot variant="danger">
        Out of stock
      </Chip>
    );
  if (item.low)
    return (
      <Chip dot variant="warning">
        Low
      </Chip>
    );
  if (item.expiringSoon)
    return (
      <Chip dot variant="warning">
        Expiring
      </Chip>
    );
  return (
    <Chip dot variant="accent">
      In stock
    </Chip>
  );
}

/*
 * A store's inventory: every product with its barcode, batch and expiry; the panel has all its
 * batches. URL state: ?show= (all; low, expiring, expired), ?q=, ?page= and ?p= (the product).
 */
export function StoreStockList({
  storeId,
  path,
  items,
  today,
  onAsk,
}: {
  storeId: string;
  path: string;
  items: StoreItem[];
  today: string;
  /** The store's own manager asks for more of a product. */
  onAsk?: (item: StoreItem) => void;
}) {
  const params = useSearchParams();
  const { freshId } = useSession();
  const tab = parseEnum(params.get('show') ?? undefined, STORE_TABS) ?? 'all';
  const q = parseQuery(params.get('q') ?? undefined);
  const wanted = params.get('p');
  const sheet = useSheet(wanted !== null);
  const searchParams = Object.fromEntries(params.entries());

  const matching = items.filter((i) => storeItemMatches(i, q));
  const counts = storeCounts(matching);
  const shown = matching.filter((i) => inStoreTab(i, tab));
  const wantedIndex = shown.findIndex((i) => i.product.id === wanted);
  const info = paginate(
    shown.length,
    params.get('page') === null && wantedIndex >= 0
      ? Math.floor(wantedIndex / PAGE_SIZE) + 1
      : parsePage(params.get('page') ?? undefined),
    PAGE_SIZE,
  );
  const rows = pageSlice(shown, info);
  const selected = rows.find((i) => i.product.id === wanted) ?? rows[0] ?? null;
  const { active, select } = useSelectedRow('p', selected?.product.id ?? null);
  const item = shown.find((i) => i.product.id === active) ?? selected;

  const columns: DataTableColumn<StoreItem>[] = [
    {
      key: 'product',
      header: 'Product',
      render: (i) => (
        <span className="block min-w-0">
          <span className="block font-semibold">{i.product.name}</span>
          <span className="block text-[11px] text-muted">
            {i.product.unit}
            {i.product.storeId && ' · store’s own'}
          </span>
        </span>
      ),
    },
    {
      key: 'barcode',
      phone: 'field',
      hideBelow: 740,
      header: 'Barcode',
      width: '16%',
      render: (i) => <span className="tabular-nums">{i.product.barcode}</span>,
    },
    {
      key: 'batch',
      phone: 'field',
      header: 'Batch',
      width: '17%',
      render: (i) => {
        const b = firstBatch(i, today);
        return (
          <span className="block whitespace-nowrap">
            {b.batchNo}
            <span className="block text-[11px] text-muted phone:ml-1.5 phone:inline">
              {formatDate(b.madeOn)}
              {i.batches.length > 1 && ` · +${i.batches.length - 1}`}
            </span>
          </span>
        );
      },
    },
    {
      key: 'expiry',
      phone: 'field',
      header: 'Expiry',
      width: '15%',
      render: (i) => {
        const b = firstBatch(i, today);
        return b.expiresOn === null ? (
          <span className="text-muted">None</span>
        ) : (
          <span
            className={
              batchState(b, today) === 'expired'
                ? 'whitespace-nowrap text-status-red'
                : 'whitespace-nowrap'
            }
          >
            {formatDate(b.expiresOn)}
          </span>
        );
      },
    },
    {
      key: 'onHand',
      phone: 'field',
      header: 'On hand',
      width: '11%',
      numeric: true,
      render: (i) => <span className="font-bold">{formatNumber(i.onHand)}</span>,
    },
    {
      key: 'state',
      phone: 'aside',
      header: 'Status',
      width: '14%',
      render: (i) => <StateChip item={i} />,
    },
  ];

  return (
    <div className="@container mt-3 flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-[23px] @max-[960px]:[--row-active:transparent] @min-[960px]:grid-cols-[minmax(0,900fr)_minmax(0,376fr)] phone:gap-3.5">
        <Card fill as="section" aria-label="Store inventory" className="min-w-0 pb-[28px]">
          <FilterTabs
            param="show"
            aria-label="Products by state"
            value={tab}
            defaultValue="all"
            items={STORE_TABS.map((t) => ({
              value: t,
              label: STORE_TAB_LABELS[t],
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
                placeholder="Search product, barcode or batch number"
                label="Search this store"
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
            getRowId={(i) => i.product.id}
            caption={`Store inventory, ${STORE_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}. Select a row to see every batch in the panel.`}
            onRowClick={(i) => {
              select(i.product.id);
              sheet.open();
            }}
            activeId={active}
            empty={
              <ListEmptyState
                noun="products"
                query={q}
                clearSearch={{ href: hrefWith(path, searchParams, { q: null, page: null }) }}
                filtered={tab !== 'all'}
                clearFilters={{ href: path }}
                hasData={items.length > 0}
                noData={{
                  description: 'Scan the first product to put it on this store’s list.',
                  action: (
                    <Button size="sm" href={`/stores/${storeId}/add`}>
                      Add stock
                    </Button>
                  ),
                }}
              />
            }
          />
          <Pagination
            className="mt-2.5 pr-[2px]"
            noun="products"
            pathname={path}
            searchParams={{ ...searchParams, p: undefined }}
            info={info}
          />
        </Card>
        {item && (
          <SidePanel sheet={sheet} title={item.product.name}>
            <Card
              fill
              as="aside"
              aria-labelledby="store-item-title"
              className="min-w-0 pt-[28px] pb-[26px] @min-[960px]:max-h-full @min-[960px]:self-start"
            >
              <CardBody key={item.product.id} className="pane-enter">
                <div className="flex items-start gap-3.5">
                  {item.product.image ? (
                    <Image
                      src={item.product.image}
                      alt=""
                      width={64}
                      height={64}
                      unoptimized={item.product.image.startsWith('blob:')}
                      className="size-16 shrink-0 rounded-[18px] object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden
                      className="grid size-16 shrink-0 place-items-center rounded-[18px] bg-mist"
                    >
                      <Barcode size={26} weight="duotone" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <h2
                      id="store-item-title"
                      className="text-[20px] leading-[25px] font-bold tracking-[-0.02em]"
                    >
                      {item.product.name}
                    </h2>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {item.product.unit} · {item.product.category}
                    </p>
                  </div>
                </div>
                <div className="mt-3.5 flex flex-wrap gap-2">
                  {onAsk && (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={HandArrowDown}
                      onClick={() => onAsk(item)}
                    >
                      Request stock
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={Barcode}
                    href={`/stores/${storeId}/add?code=${item.product.barcode}`}
                  >
                    Add a batch
                  </Button>
                </div>

                <h3 className="mt-5 text-[13px] font-semibold">Batches</h3>
                <ul className="mt-1">
                  {item.batches.map((b) => {
                    const state = batchState(b, today);
                    return (
                      <li
                        key={b.id}
                        className="flex items-start justify-between gap-3 border-b border-line-soft py-2.5"
                      >
                        <div className="min-w-0 text-[11px] leading-4 text-muted">
                          <p className="text-[13px] font-semibold text-ink">{b.batchNo}</p>
                          <p>Batch date {formatDate(b.madeOn)}</p>
                          <p>
                            {b.expiresOn ? `Expires ${formatDate(b.expiresOn)}` : 'Does not expire'}
                          </p>
                          <p>
                            Added {formatDate(b.addedOn, 'day')} by {b.addedBy}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                          <p className="text-[13px] font-bold tabular-nums">
                            {formatNumber(b.quantity)}{' '}
                            <span className="font-normal text-muted">
                              {b.quantity === 1 ? 'unit' : 'units'}
                            </span>
                          </p>
                          {state !== 'fresh' && (
                            <Chip variant={state === 'expired' ? 'danger' : 'warning'}>
                              {state === 'expired' ? 'Expired' : 'Expiring'}
                            </Chip>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <h3 className="mt-5 text-[13px] font-semibold">Product</h3>
                <Facts
                  items={[
                    { label: 'Barcode', value: item.product.barcode },
                    { label: 'SKU', value: item.product.sku ?? 'Store’s own product' },
                    { label: 'Selling price', value: formatINR(item.product.price) },
                    { label: 'Vendor', value: item.product.vendor },
                    {
                      label: 'Keep at least',
                      value: `${formatNumber(item.minimum)} units`,
                    },
                  ]}
                />
              </CardBody>
            </Card>
          </SidePanel>
        )}
      </div>
    </div>
  );
}
