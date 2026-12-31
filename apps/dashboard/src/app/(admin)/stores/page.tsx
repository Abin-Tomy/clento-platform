import { Suspense } from 'react';
import type { Metadata } from 'next';
import { StoresLoading } from '@/components/skeletons/pages';
import { StoresView } from '@/components/stores/StoresView';
import { getPageMeta } from '@/config/pages';
import { getStoresData } from '@/lib/data/stores';

const meta = getPageMeta('/stores');

export const metadata: Metadata = { title: meta.title };

/** Stores: every shop, or the one a Store manager runs. Static; the role is applied in the browser. */
export default async function StoresPage() {
  const data = await getStoresData();
  return (
    <Suspense fallback={<StoresLoading />}>
      <StoresView meta={meta} data={data} />
    </Suspense>
  );
}
