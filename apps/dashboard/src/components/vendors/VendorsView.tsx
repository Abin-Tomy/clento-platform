'use client';

import type { ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Plus } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { SectionTabs } from '@/components/list/SectionTabs';
import { PurchaseList } from '@/components/purchases/PurchaseList';
import { ReceiptList } from '@/components/receipts/ReceiptList';
import { Button } from '@/components/ui/Button';
import type { PageMeta } from '@/config/pages';
import { isOpenPurchase } from '@/lib/data/purchaseRules';
import { parseEnum } from '@/lib/list';
import type { VendorsData } from '@/types/vendor';
import { VendorList } from './VendorList';
import { useVendors } from './useVendors';

const SECTIONS = ['details', 'received', 'orders'] as const;

const ADD: Record<(typeof SECTIONS)[number], { label: string; href: string }> = {
  details: { label: 'Add vendor', href: '/vendors/new' },
  received: { label: 'Record receipt', href: '/vendors/receipts/new' },
  orders: { label: 'New purchase order', href: '/vendors/orders/new' },
};

/**
 * Vendors: who Clento buys from (Vendor details), what has arrived (Goods received) and what was
 * ordered (Purchase orders). ?tab= picks the section; each section keeps its own filters.
 */
export function VendorsView({
  meta,
  data,
  noDataIllustration,
}: {
  meta: PageMeta;
  data: VendorsData;
  noDataIllustration: ReactNode;
}) {
  const params = useSearchParams();
  const section = parseEnum(params.get('tab') ?? undefined, SECTIONS) ?? 'details';
  const live = useVendors(data);
  const add = ADD[section];

  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          actions={
            <Button href={add.href}>
              <Plus size={16} weight="bold" aria-hidden />
              {add.label}
            </Button>
          }
        />
      }
      summary={
        <SectionTabs
          className="mt-[11px]"
          param="tab"
          aria-label="Vendor sections"
          value={section}
          items={[
            { value: 'details', label: 'Vendor details', count: live.vendors.length },
            {
              value: 'received',
              label: 'Goods received',
              count: live.receipts.filter((r) => r.status === 'draft').length || undefined,
            },
            {
              value: 'orders',
              label: 'Purchase orders',
              count: live.orders.filter(isOpenPurchase).length || undefined,
            },
          ]}
        />
      }
    >
      {section === 'details' ? (
        <VendorList live={live} noDataIllustration={noDataIllustration} />
      ) : (
        // The list and its panel, 23px apart, as on Customers.
        <div className="@container mt-3 flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-[23px] @max-[960px]:[--row-active:transparent] @min-[960px]:grid-cols-[minmax(0,900fr)_minmax(0,376fr)] phone:gap-3.5">
            {section === 'received' ? (
              <ReceiptList live={live} noDataIllustration={noDataIllustration} />
            ) : (
              <PurchaseList
                live={live}
                today={data.today}
                section={{ path: '/vendors', param: 'tab', value: 'orders' }}
                label="Purchase orders"
                noDataIllustration={noDataIllustration}
              />
            )}
          </div>
        </div>
      )}
    </PageFrame>
  );
}
