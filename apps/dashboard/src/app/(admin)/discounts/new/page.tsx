import { Suspense } from 'react';
import type { Metadata } from 'next';
import { DiscountForm } from '@/components/discounts/DiscountForm';
import { DiscountFormLoading } from '@/components/skeletons/pages';
import { getPageMeta } from '@/config/pages';
import { getDiscountsData } from '@/lib/data/discounts';

const meta = getPageMeta('/discounts/new');

export const metadata: Metadata = { title: meta.title };

/** Create discount; ?edit= changes one and ?from= copies one. */
export default async function CreateDiscountPage() {
  const data = await getDiscountsData();
  return (
    <Suspense fallback={<DiscountFormLoading />}>
      <DiscountForm meta={meta} {...data} />
    </Suspense>
  );
}
