'use client';

import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Phone, Truck } from '@phosphor-icons/react/ssr';
import { Facts, formatAt } from '@/components/detail/parts';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { useSelectedRow } from '@/components/list/useSelectedRow';
import { useCanOpen } from '@/components/session/PageLink';
import { useSession, useStockRequests } from '@/components/session/SessionProvider';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Chip, type ChipVariant } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { SidePanel, useSheet } from '@/components/ui/SidePanel';
import { useVendors } from '@/components/vendors/useVendors';
import {
  DELIVERY_TABS,
  DELIVERY_TAB_LABELS,
  buildDeliveries,
  deliveryMatches,
  deliveryUnits,
  inDeliveryTab,
} from '@/lib/data/deliveryRules';
import { formatNumber } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { Delivery, DeliveryStatus } from '@/types/delivery';
import type { VendorsData } from '@/types/vendor';

const PATH = '/products';
const PAGE_SIZE = 6;
const ANY = 'all';

const STATUS_CHIP: Record<DeliveryStatus, { label: string; variant: ChipVariant }> = {
  'on-the-way': { label: 'On the way', variant: 'warning' },
  expected: { label: 'Expected', variant: 'neutral' },
  delivered: { label: 'Delivered', variant: 'success' },
};

const COLUMNS: DataTableColumn<Delivery>[] = [
  {
    key: 'person',
    header: 'Delivery person',
    width: '27%',
    render: (d) =>
      d.person ? (
        <span className="flex items-center gap-2.5">
          <Avatar name={d.person.name || d.company} size={32} tone="mist" aria-hidden />
          <span className="min-w-0">
            <span className="block leading-4 font-semibold">{d.person.name || d.company}</span>
            <span className="block text-[11px] leading-[14px] font-normal whitespace-nowrap text-muted">
              {d.person.phone || 'No phone given'}
            </span>
          </span>
        </span>
      ) : (
        <span className="text-muted">Not assigned yet</span>
      ),
  },
  {
    key: 'id',
    phone: 'plain',
    header: 'Delivery',
    width: '12%',
    render: (d) => <span className="whitespace-nowrap">{d.id}</span>,
  },
  {
    key: 'route',
    phone: 'plain',
    header: 'From and to',
    render: (d) => (
      <span className="block">
        {d.from}
        <span className="block text-[11px] text-muted">to {d.to}</span>
      </span>
    ),
  },
  {
    key: 'units',
    phone: 'field',
    header: 'Units',
    width: '9%',
    numeric: true,
    render: (d) => formatNumber(deliveryUnits(d)),
  },
  {
    key: 'when',
    phone: 'field',
    hideBelow: 680,
    header: 'When',
    width: '17%',
    render: (d) => <span className="whitespace-nowrap">{formatAt(d.at)}</span>,
  },
  {
    key: 'status',
    phone: 'aside',
    header: 'Status',
    width: '15%',
    render: (d) => (
      <Chip dot variant={STATUS_CHIP[d.status].variant}>
        {STATUS_CHIP[d.status].label}
      </Chip>
    ),
  },
];

/**
 * Products, Deliveries: who brings the goods that come to the warehouses and the stores. URL
 * state next to ?view=deliveries: ?status= (all), ?product=, ?q=, ?page= and ?d= (the delivery in
 * the panel). Follows the orders, requests and transit details changed in this session.
 */
export function DeliveriesView({
  data,
  noDataIllustration,
}: {
  data: VendorsData;
  noDataIllustration: ReactNode;
}) {
  const params = useSearchParams();
  const { freshId } = useSession();
  const live = useVendors(data);
  const requests = useStockRequests();
  const deliveries = useMemo(
    () =>
      buildDeliveries(live.orders, requests, {
        vendor: (id) => live.vendorById.get(id)?.name ?? id,
        product: (id) => live.productById.get(id)?.name ?? id,
        location: (id) => live.locationNames[id] ?? id,
      }),
    [live, requests],
  );
  const products = useMemo(
    () =>
      [
        ...new Map(deliveries.flatMap((d) => d.lines.map((l) => [l.productId, l.name] as const))),
      ].sort((a, b) => a[1].localeCompare(b[1])),
    [deliveries],
  );

  const wanted = params.get('d');
  const sheet = useSheet(wanted !== null);
  const searchParams = Object.fromEntries(params.entries());
  const q = parseQuery(params.get('q') ?? undefined);
  const tab = parseEnum(params.get('status') ?? undefined, DELIVERY_TABS) ?? 'all';
  const asked = params.get('product');
  // A product nothing was ever delivered of is a valid link: its list is empty.
  const product = asked && live.productById.has(asked) ? asked : null;

  const matching = deliveries.filter(
    (d) => deliveryMatches(d, q) && (!product || d.lines.some((l) => l.productId === product)),
  );
  const shown = matching.filter((d) => inDeliveryTab(d, tab));
  const at = wanted ? shown.findIndex((d) => d.id === wanted) : -1;
  const info = paginate(
    shown.length,
    params.get('page') === null && at >= 0
      ? Math.floor(at / PAGE_SIZE) + 1
      : parsePage(params.get('page') ?? undefined),
    PAGE_SIZE,
  );
  const rows = pageSlice(shown, info);
  const selected = rows.find((d) => d.id === wanted) ?? rows[0] ?? null;
  const { active, select } = useSelectedRow('d', selected?.id ?? null);
  const open = shown.find((d) => d.id === active) ?? selected;
  const options =
    product && !products.some(([id]) => id === product)
      ? [...products, [product, live.productById.get(product)?.name ?? product] as const]
      : products;

  return (
    <div className="@container mt-3 flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-[23px] @max-[960px]:[--row-active:transparent] @min-[960px]:grid-cols-[minmax(0,900fr)_minmax(0,376fr)] phone:gap-3.5">
        <Card fill as="section" aria-label="Deliveries" className="min-w-0 pb-[28px]">
          <FilterTabs
            param="status"
            aria-label="Deliveries by status"
            value={tab}
            defaultValue="all"
            items={DELIVERY_TABS.map((t) => ({
              value: t,
              label: DELIVERY_TAB_LABELS[t],
              count: matching.filter((d) => inDeliveryTab(d, t)).length,
            }))}
          />
          <ListToolbar
            grow
            className="mt-[14px]"
            search={
              <ListSearch
                surface="card"
                value={q}
                placeholder="Search person, phone, vehicle or product"
                label="Search deliveries"
                className="min-w-[200px] flex-1"
              />
            }
          >
            <ListSelect
              surface="card"
              param="product"
              label="Product"
              value={product ?? ANY}
              defaultValue={ANY}
              options={[
                { value: ANY, label: 'All products' },
                ...options.map(([id, name]) => ({ value: id, label: name })),
              ]}
            />
          </ListToolbar>
          <DataTable
            fill
            className="mt-[7px]"
            columns={COLUMNS}
            rows={rows}
            rowSize="airy"
            tightBelow={880}
            freshId={freshId}
            getRowId={(d) => d.id}
            caption={`Deliveries, ${DELIVERY_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}. Select a row to see the delivery person in the panel.`}
            onRowClick={(d) => {
              select(d.id);
              sheet.open();
            }}
            activeId={active}
            empty={
              <ListEmptyState
                noun="deliveries"
                query={q}
                clearSearch={{
                  href: hrefWith(PATH, searchParams, { q: null, page: null, d: null }),
                }}
                filtered={tab !== 'all' || product !== null}
                clearFilters={{ href: `${PATH}?view=deliveries` }}
                hasData={deliveries.length > 0}
                noData={{
                  description: 'Deliveries from vendors and to the stores show here.',
                  illustration: noDataIllustration,
                }}
              />
            }
          />
          <Pagination
            className="mt-2.5 pr-[2px]"
            noun="deliveries"
            pathname={PATH}
            searchParams={{ ...searchParams, d: undefined }}
            info={info}
          />
        </Card>
        {open && (
          <SidePanel sheet={sheet} title={`Delivery ${open.id}`}>
            <DeliveryPanel key={open.id} delivery={open} />
          </SidePanel>
        )}
      </div>
    </div>
  );
}

/** Who brings one delivery, how to reach them, and what they bring. */
function DeliveryPanel({ delivery: d }: { delivery: Delivery }) {
  const canOpen = useCanOpen();
  const { person } = d;
  const chip = STATUS_CHIP[d.status];
  const name = person?.name || d.company;
  return (
    <Card
      fill
      as="aside"
      aria-labelledby="delivery-panel-title"
      className="min-w-0 pt-[28px] pb-[26px] @min-[960px]:max-h-full @min-[960px]:self-start"
    >
      <CardBody className="pane-enter">
        <div className="flex items-start gap-3.5">
          {person ? (
            <Avatar name={name} size={52} tone="ink" aria-hidden />
          ) : (
            <span
              aria-hidden
              className="grid size-[52px] shrink-0 place-items-center rounded-full bg-mist"
            >
              <Truck size={24} weight="duotone" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h2
              id="delivery-panel-title"
              className="text-[20px] leading-[25px] font-bold tracking-[-0.02em] [overflow-wrap:anywhere]"
            >
              {person ? name : 'Nobody assigned yet'}
            </h2>
            <p className="mt-0.5 text-[11px] text-muted">
              {person
                ? `Delivery person · ${d.company}`
                : 'Shows here once the vendor sends the goods.'}
            </p>
          </div>
        </div>
        {person?.phone && (
          <Button
            size="sm"
            icon={Phone}
            className="mt-3.5"
            href={`tel:${person.phone.replace(/\s/g, '')}`}
            aria-label={`Call ${name}`}
          >
            Call
          </Button>
        )}
        <Facts
          className="mt-3"
          items={[
            ...(person
              ? [
                  { label: 'Phone', value: person.phone },
                  { label: 'Vehicle', value: person.vehicle },
                  { label: 'Works for', value: d.company },
                ]
              : []),
            { label: 'Delivery', value: d.id },
            {
              label: 'Status',
              value: (
                <Chip dot variant={chip.variant}>
                  {chip.label}
                </Chip>
              ),
            },
            { label: 'From', value: d.from },
            { label: 'To', value: d.to },
            {
              label:
                d.status === 'delivered' ? 'Delivered' : d.kind === 'store' ? 'Sent' : 'Expected',
              value: formatAt(d.at),
            },
            ...(d.trackingNo ? [{ label: 'Tracking no.', value: d.trackingNo }] : []),
          ]}
        />
        <h3 className="mt-5 text-[13px] font-semibold">Bringing</h3>
        <ul className="mt-1">
          {d.lines.map((l) => (
            <li
              key={l.productId}
              className="flex min-h-[39px] items-center justify-between gap-3 border-b border-line-soft py-1.5 text-[13px]"
            >
              <span className="min-w-0">{l.name}</span>
              <span className="shrink-0 font-semibold tabular-nums">
                {formatNumber(l.quantity)}
              </span>
            </li>
          ))}
        </ul>
        {canOpen(d.href) && (
          <Button size="sm" variant="secondary" href={d.href} className="mt-4">
            {d.kind === 'vendor' ? 'Open purchase order' : 'Open stock request'}
          </Button>
        )}
      </CardBody>
    </Card>
  );
}
