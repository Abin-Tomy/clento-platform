import type { Metadata } from 'next';
import { OrderForm } from '@/components/orders/OrderForm';
import { getPageMeta } from '@/config/pages';
import { getCustomerChoices } from '@/lib/data/customers';
import { getOrderProducts, maxOrderId } from '@/lib/data/orders';

const meta = getPageMeta('/orders/new');

export const metadata: Metadata = { title: meta.title };

/** Create order (step 20). Static; saving keeps the order for the session only. */
export default async function CreateOrderPage() {
  const [customers, products] = await Promise.all([getCustomerChoices(), getOrderProducts()]);
  return <OrderForm meta={meta} customers={customers} products={products} maxId={maxOrderId()} />;
}
