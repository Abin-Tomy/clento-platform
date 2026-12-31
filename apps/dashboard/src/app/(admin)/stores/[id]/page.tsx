import { Suspense } from 'react';
import type { Metadata } from 'next';
import { NotFoundView } from '@/components/layout/NotFoundView';
import { StoreLoading } from '@/components/skeletons/pages';
import { StoreView } from '@/components/stores/StoreView';
import { Illustration } from '@/components/ui/Illustration';
import { getStoreIds, getStoresData } from '@/lib/data/stores';

export async function generateStaticParams() {
  return (await getStoreIds()).map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps<'/stores/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const { stores } = await getStoresData();
  return { title: stores.find((s) => s.id === id)?.name ?? 'Store not found' };
}

/** One store: its inventory by batch, restock suggestions and the messages it sent. */
export default async function StorePage({ params }: PageProps<'/stores/[id]'>) {
  const { id } = await params;
  return (
    <Suspense fallback={<StoreLoading />}>
      <StoreView
        key={id}
        storeId={id}
        data={await getStoresData()}
        notFound={<NotFoundView illustration={<Illustration name="empty" height={120} />} />}
      />
    </Suspense>
  );
}
