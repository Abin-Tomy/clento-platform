'use client';

import { Suspense, useRef, useState, type ReactNode } from 'react';
import { Plus } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { useLiveStock, useSession, useToPack } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { StatCard } from '@/components/ui/StatCard';
import { SidePanel, useSheet } from '@/components/ui/SidePanel';
import { isPhone } from '@/lib/use-phone';
import { isOut, lowStockLines, stockAt, stockValue } from '@/lib/data/rules';
import { formatINR, formatNumber } from '@/lib/format';
import type { PageMeta } from '@/config/pages';
import type { LocationId, StockLocation } from '@/types/inventory';
import { AdjustPanel, type AdjustPanelHandle } from './AdjustPanel';
import { InventoryList, sortByUrgency } from './InventoryList';

export interface InventoryViewProps {
  meta: PageMeta;
  locations: StockLocation[];
  /** Illustration for the no stock lines state, rendered on the server. */
  noDataIllustration: ReactNode;
}

export interface AdjustTarget {
  productId: string;
  location: LocationId;
}

/** Goods received, Record receipt: the product and location in the adjust panel come along. */
function receiveHref(target: AdjustTarget | null): string {
  if (!target) return '/goods-received/new';
  const query = new URLSearchParams({ product: target.productId, location: target.location });
  return `/goods-received/new?${query}`;
}

/**
 * Inventory (11-inventory). Figures come from the stock lines with this session's changes
 * (SessionProvider), so packing an order or saving an adjustment updates them at once.
 * The list reads its filters from the URL, so it renders below a Suspense boundary and the
 * page stays static.
 */
export function InventoryView({ meta, locations, noDataIllustration }: InventoryViewProps) {
  const lines = useLiveStock();
  const { baseline } = useSession();
  const toPackOrders = useToPack('all');
  const panel = useRef<AdjustPanelHandle>(null);
  const sheet = useSheet();
  const [target, setTarget] = useState<AdjustTarget | null>(() => {
    const first = sortByUrgency(baseline.stock)[0];
    return first ? { productId: first.productId, location: 'main' } : null;
  });

  const low = lowStockLines(lines).length;
  const out = lines.filter(isOut).length;
  const reserved = lines.reduce((sum, l) => sum + stockAt(l, 'all').committed, 0);

  function select(next: AdjustTarget, focus = false) {
    setTarget(next);
    sheet.open();
    // On a phone the sheet takes the focus, so the keyboard does not cover it at once.
    if (focus && !isPhone()) panel.current?.focusChange();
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
            <>
              {/* Record receipt, starting with the product and location in the adjust panel. */}
              <Button href={receiveHref(target)}>
                <Plus size={16} weight="bold" aria-hidden />
                Receive stock
              </Button>
            </>
          }
        />
      }
      summary={
        <>
          {/* 11: four 87px figure cards 23px apart at y 140, the list 12px below. */}
          <section
            aria-label="Inventory figures"
            className="mt-[11px] grid grid-cols-2 gap-[23px] lg:grid-cols-4 phone:gap-3.5"
          >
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
          </section>
        </>
      }
    >
      {/* 977px list and 299px panel, 23px apart, at 1440 with the rail closed. */}
      <div className="@container mt-3 flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] gap-[23px] @max-[960px]:shrink-0 @max-[960px]:pb-[18px] @min-[960px]:grid-cols-[minmax(0,977fr)_minmax(0,299fr)] @min-[960px]:grid-rows-[minmax(0,1fr)] phone:gap-3.5">
          <Suspense
            fallback={
              <Card fill as="section" aria-label="Stock by product">
                <p className="text-[13px] text-muted">Loading stock…</p>
              </Card>
            }
          >
            <InventoryList
              lines={lines}
              locations={locations}
              selected={target}
              onSelect={select}
              noDataIllustration={noDataIllustration}
            />
          </Suspense>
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
                onSaved={sheet.close}
              />
            </ScrollArea>
          </SidePanel>
        </div>
      </div>
    </PageFrame>
  );
}
