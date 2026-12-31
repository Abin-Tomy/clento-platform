import { Suspense } from 'react';
import type { Metadata } from 'next';
import { VendorForm } from '@/components/vendors/VendorForm';
import { VendorFormLoading } from '@/components/skeletons/pages';
import { getPageMeta } from '@/config/pages';
import { getVendorsData } from '@/lib/data/vendors';

const meta = getPageMeta('/vendors/new');

export const metadata: Metadata = { title: meta.title };

/** Add vendor, or edit one with ?edit=. Static: the search params are read in the browser. */
export default async function Page() {
  const { vendors } = await getVendorsData();
  return (
    <Suspense fallback={<VendorFormLoading />}>
      <VendorForm meta={meta} vendors={vendors} />
    </Suspense>
  );
}
