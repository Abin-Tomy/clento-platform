'use client';

import { useMemo, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { ArrowUUpLeft, Plus } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { FilterTabs } from '@/components/list/FilterTabs';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import {
  ORDER_RANGES,
  ORDER_SORTS,
  ORDER_TABS,
  ORDER_TAB_LABELS,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUSES,
  canReturn,
  filterOrders,
  liveOrders,
  orderListPage,
  orderSummary,
  type IndexedOrder,
} from '@/lib/data/orderRules';
import { formatINR, formatNumber, formatPercent } from '@/lib/format';
import { hrefWith, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { PageMeta } from '@/config/pages';
import type {
  OrderBaselines,
  OrderFilter,
  OrderRange,
  OrderSort,
  PaymentStatus,
} from '@/types/order';
import { OrderTable } from './OrderTable';

const PATH = '/orders';
/** 07-orders: "Showing 1 to 9 of 412". */
const PAGE_SIZE = 9;

/** Longest first: the default comes first in the menu. */
const RANGE_ORDER: readonly OrderRange[] = ['30d', '7d', 'today'];
const RANGE_LABELS: Record<OrderRange, string> = {
  '30d': 'Date: last 30 days',
  '7d': 'Date: last 7 days',
  today: 'Date: today',
};
const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  paid: 'Paid',
  pending: 'Pending',
  overdue: 'Overdue',
};
/* 07 shows "Sort" on the closed control, so the default (newest first) carries that label. */
const SORT_LABELS: Record<OrderSort, string> = {
  newest: 'Sort',
  oldest: 'Oldest first',
  'total-desc': 'Highest total',
  'total-asc': 'Lowest total',
};

/** "+3", "-3", "0". */
const signed = (n: number) => (n > 0 ? `+${formatNumber(n)}` : formatNumber(n));

export interface OrdersViewProps {
  meta: PageMeta;
  orders: IndexedOrder[];
  baselines: OrderBaselines;
  areas: string[];
  noDataIllustration: ReactNode;
}

/** The page with the filters in the URL (below a Suspense boundary, so the page stays static). */
export function OrdersFromUrl(props: OrdersViewProps) {
  return <OrdersView {...props} search={useSearchParams().toString()} />;
}

/*
 * URL state: ?status= (all), ?range= (30d), ?payment= (any), ?method= (any), ?area= (all), ?q=, ?sort= (newest)
 * and ?page= (1). Defaults stay out of the URL. Unknown values fall back to the default and a
 * page past the end shows the last page. Filtering happens here, in the browser, so the list,
 * the tab counts and the figures follow the orders created and packed in this session.
 */
export function OrdersView({
  meta,
  orders: stored,
  baselines,
  areas,
  noDataIllustration,
  search,
}: OrdersViewProps & { search: string }) {
  const params = new URLSearchParams(search);
  const { changes } = useSession();
  const orders = useMemo(
    () => liveOrders(stored, changes.orders, changes.packed),
    [stored, changes.orders, changes.packed],
  );
  const summary = useMemo(() => orderSummary(orders, baselines), [orders, baselines]);
  const get = (key: string) => params.get(key) ?? undefined;
  const searchParams = Object.fromEntries(params.entries());
  const tab = parseEnum(get('status'), ORDER_TABS) ?? 'all';
  const sort = parseEnum(get('sort'), ORDER_SORTS) ?? 'newest';
  const filter: OrderFilter = {
    range: parseEnum(get('range'), ORDER_RANGES) ?? '30d',
    payment: parseEnum(get('payment'), PAYMENT_STATUSES),
    method: parseEnum(get('method'), PAYMENT_METHODS) ?? null,
    area: parseEnum(get('area'), areas),
    q: parseQuery(get('q')),
  };
  const list = orderListPage(
    filterOrders(orders, filter),
    tab,
    sort,
    parsePage(get('page')),
    PAGE_SIZE,
  );
  const { info } = list;

  const filtered =
    filter.q !== '' || filter.payment !== null || filter.method !== null || filter.area !== null;
  const clearHref = hrefWith(PATH, searchParams, {
    q: null,
    payment: null,
    method: null,
    area: null,
    status: null,
    page: null,
  });
  // COD, bank transfer and Razorpay orders are never in Returns: say why it is empty.
  const neverReturned = tab === 'returns' && filter.method !== null && !canReturn(filter.method);
  const empty = neverReturned ? (
    <EmptyState
      icon={ArrowUUpLeft}
      title={`No returns for ${PAYMENT_METHOD_LABELS[filter.method!]}`}
      description="Only orders paid by UPI can be returned."
      action={
        <Button size="sm" href={hrefWith(PATH, searchParams, { method: 'upi', page: null })}>
          Show UPI returns
        </Button>
      }
    />
  ) : (
    <ListEmptyState
      noun="orders"
      query={filter.q}
      clearSearch={{ href: hrefWith(PATH, searchParams, { q: null, page: null }) }}
      filtered={filtered || tab !== 'all'}
      clearFilters={{ href: clearHref }}
      hasData={summary.total > 0}
      noData={{
        description: 'Orders from the store show up here as they come in.',
        illustration: noDataIllustration,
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
            <Button href="/orders/new">
              <Plus size={16} weight="bold" aria-hidden />
              Create order
            </Button>
          }
        />
      }
      summary={
        <>
          {/* 07-orders: four 75px cards 23px apart at y 140, the list card 10px below. */}
          <section
            aria-label="Order figures"
            className="grid grid-cols-2 gap-[23px] pt-[3px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
          >
            <StatCard
              shape="compact"
              label="Orders today"
              value={formatNumber(summary.ordersToday)}
              delta={formatPercent(summary.ordersTodayChange, { signed: true })}
              trend={summary.ordersTodayChange >= 0 ? 'up' : 'down'}
            />
            <StatCard
              shape="compact"
              label="Orders to pack"
              value={formatNumber(summary.toPack)}
              delta={signed(summary.toPackChange)}
              trend={summary.toPackChange >= 0 ? 'up' : 'down'}
            />
            <StatCard
              shape="compact"
              label="Avg order value"
              value={formatINR(summary.avgOrderValue)}
              delta={formatPercent(summary.avgOrderValueChange, { signed: true })}
              trend={summary.avgOrderValueChange >= 0 ? 'up' : 'down'}
            />
            <StatCard
              shape="compact"
              label="Delivered on time"
              value={formatPercent(summary.onTimeRate)}
              delta={formatPercent(summary.onTimeRateChange, { signed: true })}
              trend={summary.onTimeRateChange >= 0 ? 'up' : 'down'}
            />
          </section>
        </>
      }
    >
      <Card
        fill="stretch"
        as="section"
        aria-label="Orders"
        className="mt-[10px] px-[28px] pt-[26px] pb-[28px] phone:p-4"
      >
        <FilterTabs
          param="status"
          aria-label="Orders by status"
          value={tab}
          defaultValue="all"
          items={ORDER_TABS.map((t) => ({
            value: t,
            label: ORDER_TAB_LABELS[t],
            count: list.counts[t],
          }))}
        />
        <ListToolbar
          grow
          className="mt-3.5"
          search={
            <ListSearch
              surface="card"
              value={filter.q}
              placeholder="Search by order, customer or SKU"
              label="Search orders"
              className="min-w-[200px] flex-1"
            />
          }
        >
          <ListSelect
            surface="card"
            param="range"
            label="Date range"
            value={filter.range}
            defaultValue="30d"
            options={RANGE_ORDER.map((r) => ({ value: r, label: RANGE_LABELS[r] }))}
          />
          <ListSelect
            surface="card"
            param="payment"
            label="Payment status"
            value={filter.payment ?? 'any'}
            defaultValue="any"
            options={[
              { value: 'any', label: 'Payment status' },
              ...PAYMENT_STATUSES.map((p) => ({ value: p, label: PAYMENT_LABELS[p] })),
            ]}
          />
          <ListSelect
            surface="card"
            param="method"
            label="Payment type"
            value={filter.method ?? 'any'}
            defaultValue="any"
            options={[
              { value: 'any', label: 'Payment type' },
              ...PAYMENT_METHODS.map((m) => ({ value: m, label: PAYMENT_METHOD_LABELS[m] })),
            ]}
          />
          <ListSelect
            surface="card"
            param="area"
            label="Delivery area"
            value={filter.area ?? 'all'}
            defaultValue="all"
            options={[
              { value: 'all', label: 'Delivery area' },
              ...areas.map((a) => ({ value: a, label: a })),
            ]}
          />
          <ListSelect
            surface="card"
            param="sort"
            label="Sort orders"
            value={sort}
            defaultValue="newest"
            options={ORDER_SORTS.map((s) => ({ value: s, label: SORT_LABELS[s] }))}
          />
        </ListToolbar>

        <OrderTable
          rows={list.rows}
          caption={`Orders, ${ORDER_TAB_LABELS[tab]}, page ${info.page} of ${info.pageCount}`}
          empty={empty}
        />
        <Pagination
          className="mt-2.5 pr-[2px]"
          noun="orders"
          pathname={PATH}
          searchParams={searchParams}
          info={info}
        />
      </Card>
    </PageFrame>
  );
}
