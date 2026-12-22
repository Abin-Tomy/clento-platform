'use client';

import { Suspense, useMemo, type ReactNode } from 'react';
import { Plus } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { useLiveReceipts } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { PageMeta } from '@/config/pages';
import type { GoodsReceivedData } from '@/types/receipt';
import { ReceiptList } from './ReceiptList';

/**
 * Goods received: stock from manufacturers, newest first, with the selected receipt's lines in
 * the panel. Receipts recorded or received in this session (SessionProvider) are merged in, so
 * the list, the tab counts and Inventory agree. The list reads its filters from the URL, so it
 * renders below a Suspense boundary and the page stays static.
 */
export function GoodsReceivedView({
  meta,
  data,
  noDataIllustration,
}: {
  meta: PageMeta;
  data: GoodsReceivedData;
  noDataIllustration: ReactNode;
}) {
  const receipts = useLiveReceipts(data.receipts);
  const productNames = useMemo(
    () => Object.fromEntries(data.products.map((p) => [p.id, p])),
    [data.products],
  );
  const locationNames = useMemo(
    () => Object.fromEntries(data.locations.map((l) => [l.id, l.short])),
    [data.locations],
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
            <Button href="/goods-received/new">
              <Plus size={16} weight="bold" aria-hidden />
              Record receipt
            </Button>
          }
        />
      }
    >
      {/* 900px list and 376px panel, 23px apart, at 1440 with the rail closed: seven columns
          need more room than Customers' five. */}
      <div className="@container mt-[3px] flex min-h-0 flex-1 flex-col">
        <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] gap-[23px] @max-[960px]:shrink-0 @max-[960px]:pb-[18px] @min-[960px]:grid-cols-[minmax(0,900fr)_minmax(0,376fr)] @min-[960px]:grid-rows-[minmax(0,1fr)] phone:gap-3.5">
          <Suspense
            fallback={
              <Card fill as="section" aria-label="Goods received">
                <p className="text-[13px] text-muted">Loading receipts…</p>
              </Card>
            }
          >
            <ReceiptList
              receipts={receipts}
              productNames={productNames}
              locationNames={locationNames}
              noDataIllustration={noDataIllustration}
            />
          </Suspense>
        </div>
      </div>
    </PageFrame>
  );
}
