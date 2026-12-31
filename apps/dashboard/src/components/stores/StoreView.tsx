'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Barcode, PaperPlaneTilt } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionTabs } from '@/components/list/SectionTabs';
import { useLiveStock } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { ModalPresence } from '@/components/ui/Presence';
import { StatCard } from '@/components/ui/StatCard';
import { getPageMeta } from '@/config/pages';
import { stockAt } from '@/lib/data/rules';
import { formatNumber } from '@/lib/format';
import { parseEnum } from '@/lib/list';
import type { StoreItem, StoresData } from '@/types/store';
import { IntimationDialog } from './IntimationDialog';
import { MessagesSent } from './MessagesSent';
import { RestockList } from './RestockList';
import { NoStore } from './StoreAccess';
import { StoreStockList } from './StoreStockList';
import { useStores } from './useStores';

const SECTIONS = ['stock', 'restock', 'sent'] as const;

/**
 * One store: what is on its shelves by batch, what it should ask for, and the messages it sent.
 * ?tab= picks the section. home: the Stores page of a Store manager, whose only store this is.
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
  const section = parseEnum(params.get('tab') ?? undefined, SECTIONS) ?? 'stock';
  const live = useStores(data);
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
  const sent = live.intimations.filter((i) => i.storeId === storeId);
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
              <Button
                variant="secondary"
                icon={PaperPlaneTilt}
                onClick={() => setAsking(low)}
                disabled={low.length === 0}
              >
                Send intimation
              </Button>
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
              { value: 'restock', label: 'Restock suggestions', count: low.length || undefined },
              { value: 'sent', label: 'Messages sent', count: sent.length || undefined },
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
          onAsk={(item) => setAsking([item])}
        />
      ) : section === 'restock' ? (
        <RestockList items={low} warehouse={warehouse} onAsk={setAsking} />
      ) : (
        <MessagesSent sent={sent} contacts={data.contacts} />
      )}

      <ModalPresence open={asking !== null}>
        {asking && (
          <IntimationDialog
            store={store}
            items={asking}
            warehouse={warehouse}
            contacts={data.contacts}
            all={live.intimations}
            onClose={() => setAsking(null)}
          />
        )}
      </ModalPresence>
    </PageFrame>
  );
}
