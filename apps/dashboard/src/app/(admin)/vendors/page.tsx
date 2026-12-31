import { Suspense } from 'react';
import type { Metadata } from 'next';
import { VendorsLoading } from '@/components/skeletons/pages';
import { Illustration } from '@/components/ui/Illustration';
import { VendorsView } from '@/components/vendors/VendorsView';
import { getPageMeta } from '@/config/pages';
import { getVendorsData } from '@/lib/data/vendors';

const meta = getPageMeta('/vendors');

export const metadata: Metadata = { title: meta.title };

/*
 * Vendors (was Goods received): vendor details, goods received and purchase orders, by ?tab=.
 * Static: the lists read their filters in the browser and merge this session's records.
 */
export default async function VendorsPage() {
  const data = await getVendorsData();
  return (
    <Suspense fallback={<VendorsLoading />}>
      <VendorsView
        meta={meta}
        data={data}
        noDataIllustration={<Illustration name="empty" height={96} />}
      />
    </Suspense>
  );
}
