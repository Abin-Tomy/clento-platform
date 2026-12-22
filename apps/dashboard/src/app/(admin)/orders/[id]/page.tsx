import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { NotFoundView } from '@/components/layout/NotFoundView';
import { OrderDetailView } from '@/components/orders/OrderDetailView';
import { SessionOrder } from '@/components/orders/SessionOrder';
import { Illustration } from '@/components/ui/Illustration';
import { getPageMeta } from '@/config/pages';
import {
  formatWhen,
  getOrder,
  getOrderCustomers,
  getOrderIds,
  getOrderProducts,
  maxOrderId,
} from '@/lib/data/orders';

/** Every mock order is prerendered. */
export async function generateStaticParams() {
  return (await getOrderIds()).map((id) => ({ id: String(id) }));
}

async function load(id: string) {
  return /^\d+$/.test(id) ? getOrder(Number(id)) : null;
}

export async function generateMetadata({ params }: PageProps<'/orders/[id]'>): Promise<Metadata> {
  const order = await load((await params).id);
  if (order) return { title: `Order ${order.ref}` };
  return { title: canBeNew((await params).id) ? `Order #${(await params).id}` : 'Order not found' };
}

/** A number after the stored ones: it can be an order created in this session. */
const canBeNew = (id: string) => /^\d{1,9}$/.test(id) && Number(id) > maxOrderId();

/**
 * Order detail (08-order-detail). An order created in this session lives in the browser only, so
 * its page is looked up there; any other unknown id renders the not-found page.
 */
export default async function OrderPage({ params }: PageProps<'/orders/[id]'>) {
  const { id } = await params;
  const order = await load(id);
  if (!order) {
    if (!canBeNew(id)) notFound();
    const [products, customers] = await Promise.all([getOrderProducts(), getOrderCustomers()]);
    return (
      <SessionOrder
        id={Number(id)}
        products={products}
        customers={customers}
        notFound={<NotFoundView illustration={<Illustration name="empty" height={120} />} />}
      />
    );
  }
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
