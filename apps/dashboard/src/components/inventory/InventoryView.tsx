'use client';

import { useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionTabs } from '@/components/list/SectionTabs';
import { PurchaseList } from '@/components/purchases/PurchaseList';
import {
  useLiveStock,
  useSession,
  useStockRequests,
  useToPack,
} from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { StatCard } from '@/components/ui/StatCard';
import { SidePanel, useSheet } from '@/components/ui/SidePanel';
import { useVendors } from '@/components/vendors/useVendors';
import { isLate, isOpenPurchase, purchaseTotal, purchaseUnits } from '@/lib/data/purchaseRules';
import { isOut, lowStockLines, stockAt, stockValue } from '@/lib/data/rules';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import { parseEnum } from '@/lib/list';
import type { PageMeta } from '@/config/pages';
import type { LocationId } from '@/types/inventory';
import type { VendorsData } from '@/types/vendor';
import { AdjustPanel, type AdjustPanelHandle } from './AdjustPanel';
import { InventoryList, sortByUrgency } from './InventoryList';
import { RequestFigures, RequestsCard } from './RequestsCard';

export interface InventoryViewProps {
  meta: PageMeta;
  /** Vendors and the orders placed with them, for Incoming orders. */
  data: VendorsData;
  /** Illustration for the no stock lines state, rendered on the server. */
  noDataIllustration: ReactNode;
}

const FIGURES = {
  stock: 'Inventory figures',
  incoming: 'Incoming order figures',
  requests: 'Stock request figures',
} as const;

export interface AdjustTarget {
  productId: string;
  location: LocationId;
}

const VIEWS = ['stock', 'incoming', 'requests'] as const;

/** Vendors, Record receipt: the product and location in the adjust panel come along. */
function receiveHref(target: AdjustTarget | null): string {
  if (!target) return '/vendors/receipts/new';
  const query = new URLSearchParams({ product: target.productId, location: target.location });
  return `/vendors/receipts/new?${query}`;
}

/**
 * Inventory (11-inventory). Figures come from the stock lines with this session's changes
 * (SessionProvider), so packing an order or saving an adjustment updates them at once.
 * Three views, by ?view=: the stock; Incoming orders, what Clento ordered from its vendors to
 * restock (status, transit and tracking); and Stock requests, what the stores and customers ask
 * Clento for. All read the URL, so the page renders them below a
 * Suspense boundary and stays static.
 */
export function InventoryView({ meta, data, noDataIllustration }: InventoryViewProps) {
  const { locations } = data;
  const params = useSearchParams();
  const view = parseEnum(params.get('view') ?? undefined, VIEWS) ?? 'stock';
  const live = useVendors(data);
  const lines = useLiveStock();
  const { baseline } = useSession();
  const toPackOrders = useToPack('all');
  const requests = useStockRequests();
  const waiting = requests.filter((r) => r.status === 'waiting');
  const panel = useRef<AdjustPanelHandle>(null);
  const sheet = useSheet();
  const [target, setTarget] = useState<AdjustTarget | null>(() => {
    const first = sortByUrgency(baseline.stock)[0];
    return first ? { productId: first.productId, location: 'main' } : null;
  });

  const low = lowStockLines(lines).length;
  const out = lines.filter(isOut).length;
  const reserved = lines.reduce((sum, l) => sum + stockAt(l, 'all').committed, 0);

  const open = live.orders.filter(isOpenPurchase);
  const inTransit = open.filter((o) => o.status === 'in-transit');
  const late = open.filter((o) => isLate(o, data.today)).length;
  const next = [...open].sort((a, b) => a.expectedOn.localeCompare(b.expectedOn))[0];

  /** What is still to come of one product. */
  function incoming(productId: string) {
    const orders = open
      .filter((o) => o.lines.some((l) => l.productId === productId))
      .sort((a, b) => a.expectedOn.localeCompare(b.expectedOn));
    if (orders.length === 0) return null;
    return {
      units: orders.reduce(
        (sum, o) => sum + purchaseUnits(o.lines.filter((l) => l.productId === productId)),
        0,
      ),
      orderId: orders[0].id,
      expectedOn: orders[0].expectedOn,
    };
  }

  function select(next: AdjustTarget, focus = false) {
    setTarget(next);
    sheet.open();
    // Not on a touch screen, where a keyboard would cover the panel at once.
    if (focus && !window.matchMedia('(pointer: coarse)').matches) panel.current?.focusChange();
  }

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          actions={
            view === 'incoming' ? (
              <Button href="/vendors/orders/new">
                <Plus size={16} weight="bold" aria-hidden />
                New purchase order
              </Button>
            ) : (
              // Record receipt, starting with the product and location in the adjust panel.
              <Button href={receiveHref(target)}>
                <Plus size={16} weight="bold" aria-hidden />
                Receive stock
              </Button>
            )
          }
        />
      }
      summary={
        <>
          <SectionTabs
            className="mt-[11px]"
            param="view"
            aria-label="Inventory views"
            value={view}
            items={[
              { value: 'stock', label: 'Stock' },
              { value: 'incoming', label: 'Incoming orders', count: open.length || undefined },
              { value: 'requests', label: 'Stock requests', count: waiting.length || undefined },
            ]}
          />
          {/* 11: four 87px figure cards 23px apart, the list 12px below. */}
          <section
            aria-label={FIGURES[view]}
            className="mt-3 grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
          >
            {view === 'requests' ? (
              <RequestFigures waiting={waiting} requests={requests} />
            ) : view === 'incoming' ? (
              <>
                <StatCard
                  shape="kpi"
                  label="Open orders"
                  value={formatNumber(open.length)}
                  footnote="Placed and not received"
                />
                <StatCard
                  shape="kpi"
                  label="In transit"
                  value={formatNumber(inTransit.length)}
                  footnote={`${formatNumber(inTransit.reduce((sum, o) => sum + purchaseUnits(o.lines), 0))} units on the road`}
                />
                <StatCard
                  shape="kpi"
                  label="Next delivery"
                  value={next ? formatDate(next.expectedOn, 'day') : 'None'}
                  footnote={
                    late > 0
                      ? `${late} ${late === 1 ? 'order is' : 'orders are'} late`
                      : 'None late'
                  }
                />
                <StatCard
                  shape="kpi"
                  label="Value to come"
                  value={formatINR(
                    open.reduce((sum, o) => sum + purchaseTotal(o.lines), 0),
                    { compact: true },
                  )}
                  footnote="At buying price"
                />
              </>
            ) : (
              <>
                <StatCard
                  shape="kpi"
                  label="Stock value"
                  value={formatINR(stockValue(lines), { compact: true })}
                  footnote={`At cost, ${locations.length} locations`}
                />
                <StatCard
                  shape="kpi"
                  label="Low stock"
                  value={formatNumber(low)}
                  footnote="Below reorder level"
                />
                <StatCard
                  shape="kpi"
                  label="Out of stock"
                  value={formatNumber(out)}
                  footnote="Hidden from customers"
                />
                <StatCard
                  shape="kpi"
                  label="Reserved for orders"
                  value={`${formatNumber(reserved)} ${reserved === 1 ? 'unit' : 'units'}`}
                  footnote={`From ${formatNumber(toPackOrders)} to-pack ${toPackOrders === 1 ? 'order' : 'orders'}`}
                />
              </>
            )}
          </section>
        </>
      }
    >
      {view === 'requests' ? (
        <RequestsCard requests={requests} />
      ) : view === 'incoming' ? (
        <div className="@container mt-3 flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-[23px] @max-[960px]:[--row-active:transparent] @min-[960px]:grid-cols-[minmax(0,900fr)_minmax(0,376fr)] phone:gap-3.5">
            <PurchaseList
              live={live}
              today={data.today}
              section={{ path: '/inventory', param: 'view', value: 'incoming' }}
              defaultTab="open"
              label="Incoming orders"
              noDataIllustration={noDataIllustration}
            />
          </div>
        </div>
      ) : (
        // 977px list and 299px panel, 23px apart, at 1440 with the rail closed.
        <div className="@container mt-3 flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-[23px] @max-[960px]:[--row-active:transparent] @min-[960px]:grid-cols-[minmax(0,977fr)_minmax(0,299fr)] phone:gap-3.5">
            <InventoryList
              lines={lines}
              locations={locations}
              selected={target}
              onSelect={select}
              noDataIllustration={noDataIllustration}
            />
            <SidePanel sheet={sheet} title="Adjust stock">
              {/* Scrolls on its own when the form is taller than the list's row. */}
              <ScrollArea
                fade="both"
                aria-label="Adjust stock panel"
                className="-mr-2 min-w-0 pr-0.5 @min-[960px]:max-h-full @min-[960px]:self-start"
              >
                <AdjustPanel
                  ref={panel}
                  lines={lines}
                  locations={locations}
                  target={target}
                  incoming={incoming}
                  onSaved={sheet.close}
                />
              </ScrollArea>
            </SidePanel>
          </div>
        </div>
      )}
    </PageFrame>
  );
}
