import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OrderDetailView } from '@/components/orders/OrderDetailView';
import { getPageMeta } from '@/config/pages';
import { formatWhen, getOrder, getOrderIds } from '@/lib/data/orders';

/** Every mock order is prerendered; an unknown id renders the not-found page. */
export async function generateStaticParams() {
  return (await getOrderIds()).map((id) => ({ id: String(id) }));
}

async function load(id: string) {
  return /^\d+$/.test(id) ? getOrder(Number(id)) : null;
}

export async function generateMetadata({ params }: PageProps<'/orders/[id]'>): Promise<Metadata> {
  const order = await load((await params).id);
  return { title: order ? `Order ${order.ref}` : 'Order not found' };
}

/** Order detail (08-order-detail). */
export default async function OrderPage({ params }: PageProps<'/orders/[id]'>) {
  const order = await load((await params).id);
  if (!order) notFound();
  // "Placed today, 8:05 am" / "Placed 29 Nov, 1:23 pm".
  const when = formatWhen(order.date, order.time).replace(/^(Today|Yesterday)/, (w) =>
    w.toLowerCase(),
  );
  const meta = getPageMeta('/orders/[id]', {
    ref: order.ref,
    placed: `Placed ${when}`,
    customer: order.customer.name,
    area: order.customer.area,
  });
  return <OrderDetailView key={order.id} order={order} meta={meta} />;
}
