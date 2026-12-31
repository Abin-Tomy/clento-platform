import { Suspense } from 'react';
import type { Metadata } from 'next';
import { PurchaseForm } from '@/components/purchases/PurchaseForm';
import { PurchaseFormLoading } from '@/components/skeletons/pages';
import { getPageMeta } from '@/config/pages';
import { getVendorsData } from '@/lib/data/vendors';

const meta = getPageMeta('/vendors/orders/new');

export const metadata: Metadata = { title: meta.title };

/** New purchase order; ?vendor= and ?product= start it. Static: the search params are read in the browser. */
export default async function Page() {
  const data = await getVendorsData();
  return (
    <Suspense fallback={<PurchaseFormLoading />}>
      <PurchaseForm meta={meta} data={data} />
    </Suspense>
  );
}
