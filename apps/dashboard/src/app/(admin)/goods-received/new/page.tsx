import { Suspense } from 'react';
import type { Metadata } from 'next';
import { ReceiptForm } from '@/components/receipts/ReceiptForm';
import { ReceiptFormLoading } from '@/components/skeletons/pages';
import { getPageMeta } from '@/config/pages';
import { getGoodsReceivedData } from '@/lib/data/receipts';

const meta = getPageMeta('/goods-received/new');

export const metadata: Metadata = { title: meta.title };

/*
 * Record receipt (step 18). Static: ?product= and ?location= (from Inventory's Receive stock)
 * are read in the browser, below a Suspense boundary.
 */
export default async function RecordReceiptPage() {
  const data = await getGoodsReceivedData();
  return (
    <Suspense fallback={<ReceiptFormLoading />}>
      <ReceiptForm meta={meta} data={data} />
    </Suspense>
  );
}
