import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ReceiptForm } from '@/components/receipts/ReceiptForm';
import { ReceiptFormLoading } from '@/components/skeletons/pages';
import { getPageMeta } from '@/config/pages';
import { getVendorsData } from '@/lib/data/vendors';

const meta = getPageMeta('/vendors/receipts/new');

export const metadata: Metadata = { title: meta.title };

/** Record receipt; ?product= and ?location= start it. Static: the search params are read in the browser. */
export default async function Page() {
  const data = await getVendorsData();
  return (
    <Suspense fallback={<ReceiptFormLoading />}>
      <ReceiptForm meta={meta} data={data} />
    </Suspense>
  );
}
