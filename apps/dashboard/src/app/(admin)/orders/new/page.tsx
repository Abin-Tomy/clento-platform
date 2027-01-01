import { Suspense } from 'react';
import type { Metadata } from 'next';
import { OrderForm } from '@/components/orders/OrderForm';
import { OrderFormLoading } from '@/components/skeletons/pages';
import { getPageMeta } from '@/config/pages';
import { getCustomerChoices } from '@/lib/data/customers';
import { getOrderProducts, maxOrderId } from '@/lib/data/orders';

const meta = getPageMeta('/orders/new');

export const metadata: Metadata = { title: meta.title };

/*
 * Create order (step 20). Static: ?customer= and ?items= are read in the browser, below a Suspense
 * boundary. Saving keeps the order for the session only.
 */
export default async function CreateOrderPage() {
  const [customers, products] = await Promise.all([getCustomerChoices(), getOrderProducts()]);
  return (
    <Suspense fallback={<OrderFormLoading />}>
      <OrderForm meta={meta} customers={customers} products={products} maxId={maxOrderId()} />
    </Suspense>
  );
}
