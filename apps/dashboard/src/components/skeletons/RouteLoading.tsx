'use client';

import type { ComponentType } from 'react';
import { usePathname } from 'next/navigation';
import { ListCardSkeleton, PageHeaderSkeleton, SkeletonPage } from './blocks';
import {
  AssignStaffLoading,
  BookingFormLoading,
  BookingsLoading,
  ComplaintsLoading,
  ContractFormLoading,
  ContractsLoading,
  CustomerFormLoading,
  CustomersLoading,
  FinanceLoading,
  GoodsReceivedLoading,
  InventoryLoading,
  InvoiceFormLoading,
  InvoicesLoading,
  OrderDetailLoading,
  OrderFormLoading,
  OrdersLoading,
  OverviewLoading,
  ProductFormLoading,
  ProductsLoading,
  ReceiptFormLoading,
  SettingsLoading,
  StaffFormLoading,
  StaffLoading,
  TicketFormLoading,
} from './pages';

/*
 * Route skeletons by path, most specific first. Each route also has its own loading.tsx with
 * the same skeleton; this table is for the (admin) group's loading.tsx, which Next.js shows
 * while a route's own loading boundary has not reached the browser yet (a link that was not
 * prefetched, or the first visit in dev). It used to be one generic "Loading" card.
 */
const ROUTES: Array<[RegExp, ComponentType]> = [
  [/^\/overview\/?$/, OverviewLoading],
  [/^\/bookings\/new\/?$/, BookingFormLoading],
  [/^\/bookings\/?$/, BookingsLoading],
  [/^\/assign-staff\/?$/, AssignStaffLoading],
  [/^\/contracts\/new\/?$/, ContractFormLoading],
  [/^\/contracts\/?$/, ContractsLoading],
  [/^\/orders\/new\/?$/, OrderFormLoading],
  [/^\/orders\/[^/]+\/?$/, OrderDetailLoading],
  [/^\/orders\/?$/, OrdersLoading],
  [/^\/products\/[^/]+\/?$/, ProductFormLoading],
  [/^\/products\/?$/, ProductsLoading],
  [/^\/inventory\/?$/, InventoryLoading],
  [/^\/goods-received\/new\/?$/, ReceiptFormLoading],
  [/^\/goods-received\/?$/, GoodsReceivedLoading],
  [/^\/customers\/new\/?$/, CustomerFormLoading],
  [/^\/customers\/?$/, CustomersLoading],
  [/^\/staff\/new\/?$/, StaffFormLoading],
  [/^\/staff\/?$/, StaffLoading],
  [/^\/complaints\/new\/?$/, TicketFormLoading],
  [/^\/complaints\/?$/, ComplaintsLoading],
  [/^\/finance\/invoices\/new\/?$/, InvoiceFormLoading],
  [/^\/finance\/invoices\/?$/, InvoicesLoading],
  [/^\/finance\/?$/, FinanceLoading],
  [/^\/settings\/?$/, SettingsLoading],
];

/** Any other path (dev pages, unknown URLs): a page header and one list card. */
function GenericLoading() {
  return (
    <SkeletonPage label="the page" header={<PageHeaderSkeleton />}>
      <ListCardSkeleton className="mt-1" rows={6} />
    </SkeletonPage>
  );
}

/** The skeleton of the page being opened, picked from the URL. */
export function RouteLoading() {
  const pathname = usePathname();
  const Skeleton = ROUTES.find(([pattern]) => pattern.test(pathname))?.[1] ?? GenericLoading;
  return <Skeleton />;
}
