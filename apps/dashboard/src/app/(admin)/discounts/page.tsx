import { Suspense } from 'react';
import type { Metadata } from 'next';
import { DiscountsView } from '@/components/discounts/DiscountsView';
import { DiscountsLoading } from '@/components/skeletons/pages';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { getDiscountsData } from '@/lib/data/discounts';

const meta = getPageMeta('/discounts');

export const metadata: Metadata = { title: meta.title };

/** Discounts: coupon codes. Static; the filters are read in the browser. */
export default async function DiscountsPage() {
  const { discounts, today } = await getDiscountsData();
  return (
    <Suspense fallback={<DiscountsLoading />}>
      <DiscountsView
        meta={meta}
        discounts={discounts}
        today={today}
        noDataIllustration={<Illustration name="empty" height={96} />}
      />
    </Suspense>
  );
}
