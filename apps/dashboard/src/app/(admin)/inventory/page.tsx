import { Suspense } from 'react';
import type { Metadata } from 'next';
import { InventoryView } from '@/components/inventory/InventoryView';
import { InventoryLoading } from '@/components/skeletons/pages';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { getVendorsData } from '@/lib/data/vendors';

const meta = getPageMeta('/inventory');

export const metadata: Metadata = { title: meta.title };

/*
 * Inventory (11-inventory). Static: the stock lines reach the client through the admin
 * layout's session baseline, and the views read ?view=, ?location=, ?q= and ?page= in the browser.
 */
export default async function InventoryPage() {
  const data = await getVendorsData();
  return (
    <Suspense fallback={<InventoryLoading />}>
      <InventoryView
        meta={meta}
        data={data}
        noDataIllustration={<Illustration name="empty" height={96} />}
      />
    </Suspense>
  );
}
