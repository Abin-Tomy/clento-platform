'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Barcode, HandArrowDown, Tray } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionTabs } from '@/components/list/SectionTabs';
import { RequestList } from '@/components/requests/RequestList';
import { useLiveStock, useStockRequests } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ModalPresence } from '@/components/ui/Presence';
import { StatCard } from '@/components/ui/StatCard';
import { getPageMeta } from '@/config/pages';
import { stockAt } from '@/lib/data/rules';
import { formatNumber } from '@/lib/format';
import { parseEnum } from '@/lib/list';
import type { StoreItem, StoresData } from '@/types/store';
import { AskDialog } from './AskDialog';
import { RestockList } from './RestockList';
import { NoStore } from './StoreAccess';
import { StoreStockList } from './StoreStockList';
import { useStores } from './useStores';

const SECTIONS = ['stock', 'requests', 'restock'] as const;

/**
 * One store: what is on its shelves by batch, and the stock it asked for, to send or decline. The
 * store asks Clento, never the other way round, so only its own manager sees what to ask for and
 * Request stock. ?tab= picks the section. home: the Stores page of a Store manager, whose only
 * store this is.
 */
export function StoreView({
  storeId,
  data,
  home = false,
  notFound = null,
}: {
  storeId: string;
  data: StoresData;
  home?: boolean;
  notFound?: ReactNode;
}) {
  const params = useSearchParams();
  const live = useStores(data);
  const wanted = parseEnum(params.get('tab') ?? undefined, SECTIONS) ?? 'stock';
  const section = wanted === 'restock' && !live.isManager ? 'stock' : wanted;
  const allRequests = useStockRequests();
  const stock = useLiveStock();
  const [asking, setAsking] = useState<StoreItem[] | null>(null);
  const warehouse = useMemo(
    () => new Map(stock.map((l) => [l.productId, stockAt(l, 'all').available])),
    [stock],
  );

  const store = live.stores.find((s) => s.id === storeId);
  if (!store)
    return live.isManager && data.stores.some((s) => s.id === storeId) ? (
      <NoStore other />
    ) : (
      notFound
    );

  const items = live.itemsOf(storeId);
  const low = items.filter((i) => i.low);
  const requests = allRequests.filter((r) => r.sourceId === storeId);
  const waiting = requests.filter((r) => r.status === 'waiting').length;
  const meta = getPageMeta('/stores/[id]', { name: store.name, address: store.address });

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={home ? 'Stock / Stores' : meta.breadcrumb}
          title={meta.title}
          subtitle={`${meta.subtitle} · open ${store.hours}`}
          spacing="tight"
          actions={
            <>
              {live.isManager && (
                <Button
                  variant="secondary"
                  icon={HandArrowDown}
                  onClick={() => setAsking(low)}
                  disabled={low.length === 0}
                >
                  Request stock
                </Button>
              )}
              <Button icon={Barcode} href={`/stores/${storeId}/add`}>
                Add stock
              </Button>
            </>
          }
        />
      }
      summary={
        <>
          <section
            aria-label="Store figures"
            className="mt-[11px] grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
          >
            <StatCard
              shape="kpi"
              label="Products"
              value={formatNumber(items.length)}
              footnote={`${formatNumber(items.reduce((sum, i) => sum + i.onHand, 0))} units on hand`}
            />
            <StatCard
              shape="kpi"
              label="Running low"
              value={formatNumber(low.length)}
              footnote="Below their minimum"
            />
            <StatCard
              shape="kpi"
              label="Expiring soon"
              value={formatNumber(items.filter((i) => i.expiringSoon).length)}
              footnote="Products, within 60 days"
            />
            <StatCard
              shape="kpi"
              label="Expired"
              value={formatNumber(items.reduce((sum, i) => sum + i.expired, 0))}
              footnote="Units to take off the shelf"
            />
          </section>
          <SectionTabs
            className="mt-3"
            param="tab"
            aria-label="Store sections"
            value={section}
            items={[
              { value: 'stock', label: 'Inventory' },
              { value: 'requests', label: 'Stock requests', count: waiting || undefined },
              ...(live.isManager
                ? [
                    {
                      value: 'restock',
                      label: 'Restock suggestions',
                      count: low.length || undefined,
                    },
                  ]
                : []),
            ]}
          />
        </>
      }
    >
      {section === 'stock' ? (
        <StoreStockList
          storeId={storeId}
          path={home ? '/stores' : `/stores/${storeId}`}
          items={items}
          today={data.today}
          onAsk={live.isManager ? (item) => setAsking([item]) : undefined}
        />
      ) : section === 'restock' ? (
        <RestockList items={low} warehouse={warehouse} onAsk={setAsking} />
      ) : (
        <Card fill as="section" aria-label="Stock requests" className="mt-3 min-w-0">
          <CardBody>
            <RequestList
              requests={requests}
              empty={
                <EmptyState
                  icon={Tray}
                  title="No stock requests"
                  description={
                    live.isManager
                      ? 'What you ask the warehouse for shows here, with the answer.'
                      : 'When this store asks for stock, the request shows here to send or decline.'
                  }
                />
              }
            />
          </CardBody>
        </Card>
      )}

      <ModalPresence open={asking !== null}>
        {asking && <AskDialog store={store} items={asking} onClose={() => setAsking(null)} />}
      </ModalPresence>
    </PageFrame>
  );
}
