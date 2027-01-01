'use client';

import type { ComponentType } from 'react';
import { usePathname } from 'next/navigation';
import { ListCardSkeleton, PageHeaderSkeleton, SkeletonPage } from './blocks';
import {
  AssignStaffLoading,
  BookingFormLoading,
  BookingsLoading,
  ComplaintsLoading,
  ContractDetailLoading,
  ContractFormLoading,
  ContractsLoading,
  CustomerFormLoading,
  CustomersLoading,
  DiscountFormLoading,
  DiscountsLoading,
  FinanceLoading,
  InventoryLoading,
  InvoiceFormLoading,
  InvoicesLoading,
  LiveMapLoading,
  OrderDetailLoading,
  OrderFormLoading,
  OrdersLoading,
  OverviewLoading,
  ProductFormLoading,
  ProductsLoading,
  PurchaseFormLoading,
  ReceiptFormLoading,
  SettingsLoading,
  StaffDetailLoading,
  StaffFormLoading,
  StaffLoading,
  StoreLoading,
  StoreStockFormLoading,
  StoresLoading,
  TicketFormLoading,
  VendorDetailLoading,
  VendorFormLoading,
  VendorsLoading,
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
  [/^\/contracts\/[^/]+\/?$/, ContractDetailLoading],
  [/^\/contracts\/?$/, ContractsLoading],
  [/^\/orders\/new\/?$/, OrderFormLoading],
  [/^\/orders\/[^/]+\/?$/, OrderDetailLoading],
  [/^\/orders\/?$/, OrdersLoading],
  [/^\/products\/[^/]+\/?$/, ProductFormLoading],
  [/^\/products\/?$/, ProductsLoading],
  [/^\/inventory\/?$/, InventoryLoading],
  [/^\/stores\/[^/]+\/add\/?$/, StoreStockFormLoading],
  [/^\/stores\/[^/]+\/?$/, StoreLoading],
  [/^\/stores\/?$/, StoresLoading],
  [/^\/vendors\/receipts\/new\/?$/, ReceiptFormLoading],
  [/^\/vendors\/orders\/new\/?$/, PurchaseFormLoading],
  [/^\/vendors\/new\/?$/, VendorFormLoading],
  [/^\/vendors\/[^/]+\/?$/, VendorDetailLoading],
  [/^\/vendors\/?$/, VendorsLoading],
  [/^\/discounts\/new\/?$/, DiscountFormLoading],
  [/^\/discounts\/?$/, DiscountsLoading],
  [/^\/customers\/new\/?$/, CustomerFormLoading],
  [/^\/customers\/?$/, CustomersLoading],
  [/^\/staff\/new\/?$/, StaffFormLoading],
  [/^\/staff\/[^/]+\/?$/, StaffDetailLoading],
  [/^\/staff\/?$/, StaffLoading],
  [/^\/live-map\/?$/, LiveMapLoading],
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
