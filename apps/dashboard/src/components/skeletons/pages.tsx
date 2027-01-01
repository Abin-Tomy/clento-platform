import {
  BoardSkeleton,
  ColumnsSkeleton,
  DetailSkeleton,
  FormSkeleton,
  KpiRowSkeleton,
  ListCardSkeleton,
  OverviewSkeleton,
  PageHeaderSkeleton,
  PanelSkeleton,
  SectionTabsSkeleton,
  SkeletonPage,
  SplitSkeleton,
  ToolbarRowSkeleton,
} from './blocks';

/*
 * One skeleton per route (each route's loading.tsx, and /dev/skeletons?view=<name>). Each sits
 * in the same PageFrame as its page (same scroll mode, same summary slot), with the page's own
 * spacing, so header, KPI row and the first card land where the real page draws them.
 */

export function OverviewLoading() {
  return (
    <SkeletonPage label="the overview" header={<PageHeaderSkeleton breadcrumbOnly />}>
      <OverviewSkeleton />
    </SkeletonPage>
  );
}

export function BookingsLoading() {
  return (
    <SkeletonPage
      label="bookings"
      header={<PageHeaderSkeleton titleWidth="w-[300px]" actions={2} />}
      summary={<ToolbarRowSkeleton />}
    >
      <BoardSkeleton />
    </SkeletonPage>
  );
}

export function OrdersLoading() {
  return (
    <SkeletonPage
      label="orders"
      header={<PageHeaderSkeleton titleWidth="w-[360px]" actions={2} />}
      summary={<KpiRowSkeleton shape="compact" className="pt-[3px]" />}
    >
      <ListCardSkeleton fill="stretch" className="mt-2.5" controls={4} columns={7} />
    </SkeletonPage>
  );
}

export function OrderDetailLoading() {
  return (
    <SkeletonPage
      label="the order"
      scroll="page"
      header={<PageHeaderSkeleton titleWidth="w-[300px]" actions={2} />}
    >
      <DetailSkeleton />
    </SkeletonPage>
  );
}

export function ProductsLoading() {
  return (
    <SkeletonPage
      label="products"
      header={<PageHeaderSkeleton titleWidth="w-[400px]" actions={2} />}
    >
      <ListCardSkeleton fill="stretch" className="mt-[3px]" columns={7} />
    </SkeletonPage>
  );
}

export function ProductFormLoading() {
  return (
    <SkeletonPage
      label="the product"
      scroll="page"
      header={<PageHeaderSkeleton titleWidth="w-[260px]" actions={2} />}
    >
      <FormSkeleton />
    </SkeletonPage>
  );
}

export function InventoryLoading() {
  return (
    <SkeletonPage
      label="inventory"
      header={<PageHeaderSkeleton titleWidth="w-[360px]" actions={2} />}
      summary={
        <>
          <SectionTabsSkeleton />
          <KpiRowSkeleton className="mt-3" />
        </>
      }
    >
      <SplitSkeleton
        className="mt-3"
        template="@min-[960px]:grid-cols-[minmax(0,977fr)_minmax(0,299fr)] grid-rows-[minmax(0,1fr)]"
      >
        <ListCardSkeleton tabs={false} controls={2} columns={6} rows={7} />
        <PanelSkeleton rows={5} />
      </SplitSkeleton>
    </SkeletonPage>
  );
}

export function CustomersLoading() {
  return (
    <SkeletonPage
      label="customers"
      header={<PageHeaderSkeleton titleWidth="w-[340px]" actions={2} />}
    >
      <SplitSkeleton template="@min-[960px]:grid-cols-[minmax(0,826fr)_minmax(0,449fr)] grid-rows-[minmax(0,1fr)]">
        <ListCardSkeleton columns={5} controls={2} rows={8} />
        <PanelSkeleton rows={6} />
      </SplitSkeleton>
    </SkeletonPage>
  );
}

export function VendorsLoading() {
  return (
    <SkeletonPage
      label="vendors"
      header={<PageHeaderSkeleton titleWidth="w-[220px]" actions={1} />}
      summary={<SectionTabsSkeleton count={3} />}
    >
      <ListCardSkeleton className="mt-3" tabs={false} columns={6} controls={0} rows={7} />
    </SkeletonPage>
  );
}

/** A record page (vendor, contract, staff member): a row of figures over two columns of cards. */
function RecordLoading({ label, actions = 2 }: { label: string; actions?: number }) {
  return (
    <SkeletonPage
      label={label}
      scroll="page"
      header={<PageHeaderSkeleton titleWidth="w-[340px]" actions={actions} />}
    >
      <KpiRowSkeleton className="mt-[3px]" />
      <ColumnsSkeleton
        className="mt-3"
        template="@min-[900px]:grid-cols-[minmax(0,755fr)_minmax(0,376fr)]"
        columns={[
          [420, 320],
          [220, 260],
        ]}
      />
    </SkeletonPage>
  );
}

export function CustomerDetailLoading() {
  return <RecordLoading label="the customer" actions={2} />;
}

export function VendorDetailLoading() {
  return <RecordLoading label="the vendor" />;
}

export function ContractDetailLoading() {
  return <RecordLoading label="the contract" actions={1} />;
}

export function StaffDetailLoading() {
  return <RecordLoading label="the staff profile" actions={1} />;
}

export function StoresLoading() {
  return (
    <SkeletonPage
      label="stores"
      scroll="page"
      header={<PageHeaderSkeleton titleWidth="w-[200px]" />}
    >
      <KpiRowSkeleton className="mt-[3px]" />
      <ColumnsSkeleton
        className="mt-3"
        template="@min-[760px]:grid-cols-2"
        columns={[
          [250, 250],
          [250, 250],
        ]}
      />
    </SkeletonPage>
  );
}

export function StoreLoading() {
  return (
    <SkeletonPage
      label="the store"
      header={<PageHeaderSkeleton titleWidth="w-[340px]" actions={2} />}
      summary={<KpiRowSkeleton className="mt-[11px]" />}
    >
      <SplitSkeleton
        className="mt-3"
        template="@min-[960px]:grid-cols-[minmax(0,900fr)_minmax(0,376fr)] grid-rows-[minmax(0,1fr)]"
      >
        <ListCardSkeleton columns={7} controls={0} rows={6} />
        <PanelSkeleton rows={5} />
      </SplitSkeleton>
    </SkeletonPage>
  );
}

export function DiscountsLoading() {
  return (
    <SkeletonPage
      label="discounts"
      header={<PageHeaderSkeleton titleWidth="w-[260px]" actions={1} />}
    >
      <SplitSkeleton template="@min-[960px]:grid-cols-[minmax(0,900fr)_minmax(0,376fr)] grid-rows-[minmax(0,1fr)]">
        <ListCardSkeleton columns={6} controls={0} rows={6} />
        <PanelSkeleton rows={5} />
      </SplitSkeleton>
    </SkeletonPage>
  );
}

export function ReceiptFormLoading() {
  return (
    <SkeletonPage
      label="the receipt form"
      scroll="page"
      header={<PageHeaderSkeleton titleWidth="w-[240px]" actions={2} />}
    >
      <FormSkeleton />
    </SkeletonPage>
  );
}

/** A create form (step 20): header with two actions, then form cards. */
function CreateFormLoading({ label }: { label: string }) {
  return (
    <SkeletonPage
      label={label}
      scroll="page"
      header={<PageHeaderSkeleton titleWidth="w-[240px]" actions={2} />}
    >
      <FormSkeleton />
    </SkeletonPage>
  );
}

export function CustomerFormLoading() {
  return <CreateFormLoading label="the customer form" />;
}

export function BookingFormLoading() {
  return <CreateFormLoading label="the booking form" />;
}

export function OrderFormLoading() {
  return <CreateFormLoading label="the order form" />;
}

export function ContractFormLoading() {
  return <CreateFormLoading label="the contract form" />;
}

export function StaffFormLoading() {
  return <CreateFormLoading label="the staff form" />;
}

export function TicketFormLoading() {
  return <CreateFormLoading label="the ticket form" />;
}

export function InvoiceFormLoading() {
  return <CreateFormLoading label="the invoice form" />;
}

export function VendorFormLoading() {
  return <CreateFormLoading label="the vendor form" />;
}

export function PurchaseFormLoading() {
  return <CreateFormLoading label="the purchase order form" />;
}

export function StoreStockFormLoading() {
  return <CreateFormLoading label="the add stock form" />;
}

export function DiscountFormLoading() {
  return <CreateFormLoading label="the discount form" />;
}

export function InvoicesLoading() {
  return (
    <SkeletonPage
      label="invoices"
      header={<PageHeaderSkeleton titleWidth="w-[220px]" actions={2} />}
    >
      <ListCardSkeleton className="mt-[3px]" columns={6} rows={8} />
    </SkeletonPage>
  );
}

export function ContractsLoading() {
  return (
    <SkeletonPage
      label="contracts"
      header={<PageHeaderSkeleton titleWidth="w-[420px]" actions={2} />}
      summary={<KpiRowSkeleton className="mt-[11px]" />}
    >
      <ListCardSkeleton className="mt-3" columns={6} rows={5} />
    </SkeletonPage>
  );
}

export function StaffLoading() {
  return (
    <SkeletonPage
      label="staff"
      header={<PageHeaderSkeleton titleWidth="w-[380px]" actions={1} />}
      summary={<SectionTabsSkeleton />}
    >
      <ListCardSkeleton className="mt-3" columns={6} controls={2} rows={8} />
    </SkeletonPage>
  );
}

export function LiveMapLoading() {
  return (
    <SkeletonPage
      label="the live map"
      header={<PageHeaderSkeleton titleWidth="w-[220px]" />}
      summary={<ToolbarRowSkeleton />}
    >
      <SplitSkeleton template="@min-[760px]:grid-cols-[minmax(0,1fr)_340px] grid-rows-[minmax(0,1fr)]">
        <PanelSkeleton fill rows={8} />
        <PanelSkeleton rows={8} />
      </SplitSkeleton>
    </SkeletonPage>
  );
}

export function AssignStaffLoading() {
  return (
    <SkeletonPage
      label="assign staff"
      header={<PageHeaderSkeleton titleWidth="w-[300px]" actions={1} />}
    >
      <SplitSkeleton
        gap="gap-6 phone:gap-3.5"
        template="@min-[1100px]:grid-cols-[minmax(0,288fr)_minmax(0,674fr)_minmax(0,288fr)] @min-[1100px]:grid-rows-[minmax(0,1fr)] @max-[1100px]:shrink-0 @max-[1100px]:pb-[18px] @min-[700px]:@max-[1100px]:grid-cols-[minmax(0,1fr)_280px] @min-[700px]:@max-[1100px]:items-start"
      >
        <PanelSkeleton fill rows={9} className="@min-[700px]:@max-[1100px]:col-span-2" />
        <ListCardSkeleton tabs={false} controls={2} columns={5} rows={9} />
        <PanelSkeleton rows={4} />
      </SplitSkeleton>
    </SkeletonPage>
  );
}

export function ComplaintsLoading() {
  return (
    <SkeletonPage
      label="complaints"
      header={<PageHeaderSkeleton titleWidth="w-[420px]" actions={1} />}
    >
      <SplitSkeleton
        gap="gap-6 phone:gap-3.5"
        template="@min-[1100px]:grid-cols-[344px_minmax(0,634fr)_minmax(0,288fr)] grid-rows-[minmax(0,1fr)]"
      >
        <PanelSkeleton fill rows={9} />
        <PanelSkeleton fill rows={6} className="@max-[1100px]:hidden phone:hidden" />
        <PanelSkeleton rows={5} className="@max-[1100px]:hidden" />
      </SplitSkeleton>
    </SkeletonPage>
  );
}

export function FinanceLoading() {
  return (
    <SkeletonPage
      label="finance"
      scroll="page"
      header={<PageHeaderSkeleton titleWidth="w-[270px]" actions={2} />}
    >
      <KpiRowSkeleton className="mt-[3px]" />
      <ColumnsSkeleton
        className="mt-3"
        gap="gap-6 phone:gap-3.5"
        template="@min-[960px]:grid-cols-2"
        columns={[
          [316, 357],
          [290, 290],
        ]}
      />
    </SkeletonPage>
  );
}

export function SettingsLoading() {
  return (
    <SkeletonPage
      label="settings"
      scroll="page"
      header={<PageHeaderSkeleton titleWidth="w-[260px]" actions={1} />}
    >
      <ColumnsSkeleton
        className="mt-1"
        template="@min-[760px]:grid-cols-[200px_minmax(0,1fr)] @min-[900px]:grid-cols-[240px_minmax(0,1fr)] @min-[1180px]:grid-cols-[240px_minmax(0,704fr)_minmax(0,320fr)]"
        columns={[[328], [445, 619], [155]]}
      />
    </SkeletonPage>
  );
}

/** /dev/skeletons?view=<name>: every composition by route name. */
export const SKELETON_VIEWS = {
  overview: OverviewLoading,
  bookings: BookingsLoading,
  'booking-form': BookingFormLoading,
  orders: OrdersLoading,
  'order-form': OrderFormLoading,
  'order-detail': OrderDetailLoading,
  products: ProductsLoading,
  'product-form': ProductFormLoading,
  inventory: InventoryLoading,
  customers: CustomersLoading,
  customer: CustomerDetailLoading,
  'customer-form': CustomerFormLoading,
  vendors: VendorsLoading,
  vendor: VendorDetailLoading,
  'vendor-form': VendorFormLoading,
  'purchase-form': PurchaseFormLoading,
  stores: StoresLoading,
  store: StoreLoading,
  'store-stock-form': StoreStockFormLoading,
  discounts: DiscountsLoading,
  'discount-form': DiscountFormLoading,
  'receipt-form': ReceiptFormLoading,
  contracts: ContractsLoading,
  contract: ContractDetailLoading,
  'contract-form': ContractFormLoading,
  staff: StaffLoading,
  'staff-profile': StaffDetailLoading,
  'staff-form': StaffFormLoading,
  'live-map': LiveMapLoading,
  'assign-staff': AssignStaffLoading,
  complaints: ComplaintsLoading,
  'ticket-form': TicketFormLoading,
  finance: FinanceLoading,
  invoices: InvoicesLoading,
  'invoice-form': InvoiceFormLoading,
  settings: SettingsLoading,
} as const;

export type SkeletonView = keyof typeof SKELETON_VIEWS;
