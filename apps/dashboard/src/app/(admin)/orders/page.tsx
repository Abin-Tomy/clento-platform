import { Suspense } from 'react';
import type { Metadata } from 'next';
import { OrdersFromUrl, OrdersView } from '@/components/orders/OrdersView';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import { getOrdersData } from '@/lib/data/orders';

const meta = getPageMeta('/orders');

export const metadata: Metadata = { title: meta.title };

/*
 * Orders (07). Static: the list reads ?status=, ?range=, ?payment=, ?area=, ?q=, ?sort= and
 * ?page= in the browser and applies the orders created and packed in this session. The static
 * HTML is the default list (the Suspense fallback) until the URL is read.
 */
export default async function OrdersPage() {
  const { orders, baselines, areas } = await getOrdersData();
  const props = {
    meta,
    orders,
    baselines,
    areas,
    noDataIllustration: <Illustration name="add-to-cart" height={96} />,
  };
  return (
    <Suspense fallback={<OrdersView {...props} search="" />}>
      <OrdersFromUrl {...props} />
    </Suspense>
  );
}
