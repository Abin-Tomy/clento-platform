'use client';

import { ArrowRight, Barcode, Clock, MapPin, UserCircle } from '@phosphor-icons/react/ssr';
import { ContactLines } from '@/components/detail/parts';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import type { PageMeta } from '@/config/pages';
import { formatNumber } from '@/lib/format';
import type { Store, StoreItem, StoresData } from '@/types/store';
import { NoStore } from './StoreAccess';
import { StoreView } from './StoreView';
import { useStores } from './useStores';

const total = (items: StoreItem[], of: (i: StoreItem) => number) =>
  items.reduce((sum, i) => sum + of(i), 0);

/**
 * Stores: one card per physical shop with what needs doing there. A Store manager has one store,
 * so this page is that store.
 */
export function StoresView({ meta, data }: { meta: PageMeta; data: StoresData }) {
  const live = useStores(data);
  if (live.isManager) {
    const own = live.stores[0];
    return own ? <StoreView storeId={own.id} data={data} home /> : <NoStore />;
  }

  const all = live.stores.map((store) => ({ store, items: live.itemsOf(store.id) }));
  const items = all.flatMap((s) => s.items);
  const low = items.filter((i) => i.low).length;

  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
        />
      }
    >
      <section
        aria-label="Store figures"
        className="mt-[3px] grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
      >
        <StatCard
          shape="kpi"
          label="Stores"
          value={formatNumber(all.length)}
          footnote="In Hyderabad and Secunderabad"
        />
        <StatCard
          shape="kpi"
          label="Units on shelves"
          value={formatNumber(total(items, (i) => i.onHand))}
          footnote="Apart from the warehouses"
        />
        <StatCard
          shape="kpi"
          label="Running low"
          value={formatNumber(low)}
          footnote="Products below their minimum"
        />
        <StatCard
          shape="kpi"
          label="Expired"
          value={formatNumber(total(items, (i) => i.expired))}
          footnote="Units to take off the shelf"
        />
      </section>
      <div className="@container mt-3">
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-[23px] @min-[760px]:grid-cols-2 phone:gap-3.5">
          {all.map(({ store, items: own }) => (
            <li key={store.id} className="flex">
              <StoreCard
                store={store}
                items={own}
                manager={
                  data.contacts.find((c) => c.role === 'store' && c.storeId === store.id)?.name ??
                  null
                }
              />
            </li>
          ))}
        </ul>
      </div>
    </PageFrame>
  );
}

function StoreCard({
  store,
  items,
  manager,
}: {
  store: Store;
  items: StoreItem[];
  manager: string | null;
}) {
  const low = items.filter((i) => i.low);
  const figures = [
    { label: 'Products', value: formatNumber(items.length) },
    { label: 'Running low', value: formatNumber(low.length) },
    { label: 'Expiring soon', value: formatNumber(items.filter((i) => i.expiringSoon).length) },
  ];
  return (
    <Card as="article" aria-label={store.name} className="flex w-full flex-col">
      <h2 className="text-[20px] leading-[26px] font-bold tracking-[-0.02em]">{store.name}</h2>
      <div className="mt-3">
        <ContactLines
          items={[
            { icon: MapPin, label: 'Address', value: store.address },
            { icon: Clock, label: 'Open', value: store.hours },
            { icon: UserCircle, label: 'Store manager', value: manager ?? 'No manager yet' },
          ]}
        />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3 phone:gap-2">
        {figures.map((f) => (
          <StatCard key={f.label} shape="pill" label={f.label} value={f.value} />
        ))}
      </div>
      <p className="mt-3.5 min-h-[32px] text-xs leading-4 text-muted">
        {low.length > 0
          ? `Low: ${low
              .slice(0, 3)
              .map((i) => `${i.product.name} (${i.onHand} left)`)
              .join(', ')}${low.length > 3 ? ` and ${low.length - 3} more` : ''}.`
          : 'Everything is above its minimum.'}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        <Button href={`/stores/${store.id}`} aria-label={`Open ${store.name}`}>
          Open store
          <ArrowRight size={14} weight="bold" aria-hidden />
        </Button>
        <Button
          variant="secondary"
          icon={Barcode}
          href={`/stores/${store.id}/add`}
          aria-label={`Add stock to ${store.name}`}
        >
          Add stock
        </Button>
      </div>
    </Card>
  );
}
