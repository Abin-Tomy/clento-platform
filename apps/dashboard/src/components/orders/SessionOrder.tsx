'use client';

import type { ReactNode } from 'react';
import { useOrderProducts } from '@/components/products/useOrderProducts';
import { useSession } from '@/components/session/SessionProvider';
import { getPageMeta } from '@/config/pages';
import { newOrderDetail } from '@/lib/data/orderRules';
import type { OrderCustomer, OrderProduct } from '@/types/order';
import { OrderDetailView } from './OrderDetailView';

/** The page of an order created in this session, or not found (after a reload it is gone). */
export function SessionOrder({
  id,
  products,
  customers,
  notFound,
}: {
  id: number;
  products: OrderProduct[];
  customers: OrderCustomer[];
  notFound: ReactNode;
}) {
  const { baseline, changes } = useSession();
  const catalogue = useOrderProducts(products);
  const order = changes.orders.find((o) => o.id === id);
  if (!order) return notFound;

  const added = changes.customers.find((c) => c.id === order.customerId);
  const stored = customers.find((c) => c.id === order.customerId);
  const customer: OrderCustomer = {
    id: order.customerId,
    name: order.customerName,
    kind: stored?.kind ?? added?.kind ?? null,
    email: stored?.email ?? added?.email ?? null,
    phone: stored?.phone ?? added?.phone ?? null,
    address: order.deliveryAddress,
    area: order.area,
    orderCount:
      (stored?.orderCount ?? 0) +
      changes.orders.filter((o) => o.customerId === order.customerId).length,
  };
  return (
    <OrderDetailView
      order={newOrderDetail(order, {
        products: new Map(catalogue.map((p) => [p.id, p])),
        customer,
        placedAt: baseline.packedAt,
      })}
      slotId={order.slotId}
      meta={getPageMeta('/orders/[id]', {
        ref: `#${order.id}`,
        placed: `Placed ${baseline.packedAt.replace('Today', 'today')}`,
        customer: order.customerName,
        area: order.area,
      })}
    />
  );
}
