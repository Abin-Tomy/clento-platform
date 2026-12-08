import type { Metadata } from 'next';
import { Plus, TrayArrowDown } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { ListFilterButton } from '@/components/list/ListFilterButton';
import { ListSearch } from '@/components/list/ListSearch';
import { ListSelect } from '@/components/list/ListSelect';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { OrderTable } from '@/components/orders/OrderTable';
import { OrderTabs } from '@/components/orders/OrderTabs';
import { LiveToPack } from '@/components/session/LiveToPack';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { Illustration } from '@/components/ui/Illustration';
import { StatCard } from '@/components/ui/StatCard';
import { getPageMeta } from '@/config/pages';
import {
  ORDER_RANGES,
  ORDER_SORTS,
  ORDER_TABS,
  ORDER_TAB_LABELS,
  PAYMENT_STATUSES,
  getOrderAreas,
  getOrderList,
  getOrderSummary,
} from '@/lib/data/orders';
import { formatINR, formatNumber, formatPercent } from '@/lib/format';
import { hrefWith, parseEnum, parsePage, parseQuery } from '@/lib/list';
import type { OrderListQuery, OrderRange, OrderSort, PaymentStatus } from '@/types/order';

const meta = getPageMeta('/orders');

export const metadata: Metadata = { title: meta.title };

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

/*
 * URL state: ?status= (all), ?range= (30d), ?payment= (any), ?area= (all), ?q=, ?sort= (newest)
 * and ?page= (1). Defaults stay out of the URL. Unknown values fall back to the default and a
 * page past the end shows the last page.
 */
export default async function OrdersPage({ searchParams }: PageProps<'/orders'>) {
  const params = await searchParams;
  const areas = await getOrderAreas();
  const query: OrderListQuery = {
    tab: parseEnum(params.status, ORDER_TABS) ?? 'all',
    range: parseEnum(params.range, ORDER_RANGES) ?? '30d',
    payment: parseEnum(params.payment, PAYMENT_STATUSES),
    area: parseEnum(params.area, areas),
    q: parseQuery(params.q),
    sort: parseEnum(params.sort, ORDER_SORTS) ?? 'newest',
    page: parsePage(params.page),
    pageSize: PAGE_SIZE,
  };
  const [summary, list] = await Promise.all([getOrderSummary(), getOrderList(query)]);
  const { info } = list;

  const filtered = query.q !== '' || query.payment !== null || query.area !== null;
  const clearHref = hrefWith(PATH, params, {
    q: null,
    payment: null,
    area: null,
    status: null,
    page: null,
  });
  const empty = (
    <ListEmptyState
      noun="orders"
      query={query.q}
      clearSearch={{ href: hrefWith(PATH, params, { q: null, page: null }) }}
      filtered={filtered || query.tab !== 'all'}
      clearFilters={{ href: clearHref }}
      hasData={summary.total > 0}
      noData={{
        description: 'Orders from the store show up here as they come in.',
        illustration: <Illustration name="add-to-cart" height={96} />,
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
              {/* TODO(export): download the current list as CSV. */}
              <Button variant="secondary" icon={TrayArrowDown}>
                Export
              </Button>
              {/* TODO(overlays): open the Create order overlay. */}
              <Button>
                <Plus size={16} weight="bold" aria-hidden />
                Create order
              </Button>
            </>
          }
        />
      }
      summary={
        <>
          {/* 07-orders: four 75px cards 23px apart at y 140, the list card 10px below. */}
          <section
            aria-label="Order figures"
            className="grid grid-cols-2 gap-[23px] pt-[3px] lg:grid-cols-4"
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
              value={<LiveToPack scope="all" base={summary.toPack} />}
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
        className="mt-[10px] px-[28px] pt-[26px] pb-[28px]"
      >
        <OrderTabs
          toPackIds={list.toPackIds}
          param="status"
          aria-label="Orders by status"
          value={query.tab}
          defaultValue="all"
          items={ORDER_TABS.map((tab) => ({
            value: tab,
            label: ORDER_TAB_LABELS[tab],
            count: list.counts[tab],
          }))}
        />
        <ListToolbar grow className="mt-3.5">
          <ListSearch
            surface="card"
            value={query.q}
            placeholder="Search by order, customer or SKU"
            label="Search orders"
            className="min-w-[200px] flex-1"
          />
          <ListSelect
            surface="card"
            param="range"
            label="Date range"
            value={query.range}
            defaultValue="30d"
            options={RANGE_ORDER.map((r) => ({ value: r, label: RANGE_LABELS[r] }))}
          />
          <ListSelect
            surface="card"
            param="payment"
            label="Payment"
            value={query.payment ?? 'any'}
            defaultValue="any"
            options={[
              { value: 'any', label: 'Payment' },
              ...PAYMENT_STATUSES.map((p) => ({ value: p, label: PAYMENT_LABELS[p] })),
            ]}
          />
          <ListSelect
            surface="card"
            param="area"
            label="Delivery area"
            value={query.area ?? 'all'}
            defaultValue="all"
            options={[
              { value: 'all', label: 'Delivery area' },
              ...areas.map((a) => ({ value: a, label: a })),
            ]}
          />
          {/* TODO(overlays): open the filters panel (product, customer, amount). */}
          <ListFilterButton surface="card" label="More" />
          <ListSelect
            surface="card"
            param="sort"
            label="Sort orders"
            value={query.sort}
            defaultValue="newest"
            options={ORDER_SORTS.map((s) => ({ value: s, label: SORT_LABELS[s] }))}
          />
        </ListToolbar>

        <OrderTable
          key={hrefWith(PATH, params, {})}
          rows={list.rows}
          caption={`Orders, ${ORDER_TAB_LABELS[query.tab]}, page ${info.page} of ${info.pageCount}`}
          empty={empty}
        />
        <Pagination
          className="mt-2.5 pr-[2px]"
          noun="orders"
          pathname={PATH}
          searchParams={params}
          info={info}
        />
      </Card>
    </PageFrame>
  );
}
