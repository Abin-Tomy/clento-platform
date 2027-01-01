import { Suspense } from 'react';
import type { Metadata } from 'next';
import { LiveMapView } from '@/components/live/LiveMapView';
import { LiveMapLoading } from '@/components/skeletons/pages';
import { getPageMeta } from '@/config/pages';
import { getLiveMapData } from '@/lib/data/live';

const meta = getPageMeta('/live-map');

export const metadata: Metadata = { title: meta.title };

/* Live map. Static: ?status=, ?q= and ?p= are read, and people are moved, in the browser. */
export default async function LiveMapPage() {
  const data = await getLiveMapData();
  return (
    <Suspense fallback={<LiveMapLoading />}>
      <LiveMapView meta={meta} data={data} />
    </Suspense>
  );
}
