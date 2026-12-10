import type { Metadata } from 'next';
import { GoodsReceivedView } from '@/components/receipts/GoodsReceivedView';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { getGoodsReceivedData } from '@/lib/data/receipts';

const meta = getPageMeta('/goods-received');

export const metadata: Metadata = { title: meta.title };

/*
 * Goods received (step 18, was Purchase orders). Static: the list reads ?status=, ?q=, ?page=
 * and ?r= in the browser and merges this session's receipts.
 */
export default async function GoodsReceivedPage() {
  const data = await getGoodsReceivedData();
  return (
    <GoodsReceivedView
      meta={meta}
      data={data}
      noDataIllustration={<Illustration name="empty" height={96} />}
    />
  );
}
