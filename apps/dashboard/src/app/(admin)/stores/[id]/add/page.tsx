import { Suspense } from 'react';
import type { Metadata } from 'next';
import { NotFoundView } from '@/components/layout/NotFoundView';
import { StoreStockFormLoading } from '@/components/skeletons/pages';
import { StoreStockForm } from '@/components/stores/StoreStockForm';
import { Illustration } from '@/components/ui/Illustration';
import { getStoreIds, getStoresData } from '@/lib/data/stores';

export const metadata: Metadata = { title: 'Add stock' };

export async function generateStaticParams() {
  return (await getStoreIds()).map((id) => ({ id }));
}

/** Add stock to a store by barcode; ?code= starts with one. */
export default async function AddStoreStockPage({ params }: PageProps<'/stores/[id]/add'>) {
  const { id } = await params;
  return (
    <Suspense fallback={<StoreStockFormLoading />}>
      <StoreStockForm
        key={id}
        storeId={id}
        data={await getStoresData()}
        notFound={<NotFoundView illustration={<Illustration name="empty" height={120} />} />}
      />
    </Suspense>
  );
}
