'use client';

import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import {
  EnvelopeSimple,
  MapPin,
  PencilSimple,
  Phone,
  Plus,
  UserCircle,
} from '@phosphor-icons/react/ssr';
import { ContactLines, DETAIL_COLUMN, DETAIL_GRID, Facts } from '@/components/detail/parts';
import { FormSection } from '@/components/form/FormSection';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { StatCard } from '@/components/ui/StatCard';
import { TableCell } from '@/components/ui/TableCell';
import { getPageMeta } from '@/config/pages';
import { isOpenPurchase, paymentTerms, purchaseHistory } from '@/lib/data/purchaseRules';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import type { PurchaseHistoryRow, VendorsData } from '@/types/vendor';
import { VendorBills } from './VendorBills';
import { VendorContracts } from './VendorContracts';
import { PURCHASE_CHIP } from './labels';
import { useVendors, type LiveVendorProduct } from './useVendors';

const PRODUCT_COLUMNS: DataTableColumn<LiveVendorProduct>[] = [
  {
    key: 'product',
    header: 'Product',
    render: (p) => (
      <TableCell.Product
        title={p.name}
        subtitle={`${p.unit} · ${p.category}`}
        imageSrc={p.image || undefined}
        href={`/products/${p.id}`}
      />
    ),
  },
  {
    key: 'sku',
    phone: 'plain',
    hideBelow: 680,
    header: 'SKU',
    width: '18%',
    render: (p) => <span className="whitespace-nowrap">{p.sku}</span>,
  },
  {
    key: 'cost',
    phone: 'field',
    header: 'Buying price',
    width: '14%',
    numeric: true,
    render: (p) =>
      p.cost === null ? <span className="text-muted">Not set</span> : formatINR(p.cost),
  },
  {
    key: 'price',
    phone: 'field',
    header: 'Selling price',
    width: '14%',
    numeric: true,
    render: (p) => <span className="font-semibold">{formatINR(p.price)}</span>,
  },
  {
    key: 'stock',
    phone: 'aside',
    header: 'Available',
    width: '15%',
    numeric: true,
    render: (p) => (
      <span className="whitespace-nowrap">
        {formatNumber(p.available)}
        {p.low && (
          <Chip variant="warning" className="ml-2">
            Low
          </Chip>
        )}
      </span>
    ),
  },
];

const HISTORY_COLUMNS: DataTableColumn<PurchaseHistoryRow>[] = [
  {
    key: 'id',
    header: 'Purchase',
    width: '13%',
    render: (h) => <span className="font-semibold whitespace-nowrap">{h.id}</span>,
  },
  {
    key: 'date',
    phone: 'plain',
    header: 'Date',
    width: '12%',
    render: (h) => <span className="whitespace-nowrap">{formatDate(h.date, 'day')}</span>,
  },
  {
    key: 'items',
    phone: 'plain',
    header: 'Products',
    render: (h) => <span className="line-clamp-2 text-xs leading-4">{h.items}</span>,
  },
  {
    key: 'units',
    phone: 'field',
    header: 'Units',
    width: '10%',
    numeric: true,
    render: (h) => formatNumber(h.units),
  },
  {
    key: 'amount',
    phone: 'field',
    header: 'Amount',
    width: '14%',
    numeric: true,
    render: (h) => <span className="font-semibold">{formatINR(h.amount)}</span>,
  },
  {
    key: 'status',
    phone: 'aside',
    header: 'Status',
    width: '15%',
    render: (h) => (
      <Chip dot variant={PURCHASE_CHIP[h.status].variant}>
        {PURCHASE_CHIP[h.status].label}
      </Chip>
    ),
  },
];

/**
 * One vendor: who they are, every product they provide at today's prices, what was bought from
 * them, the contracts with them, and their old bills. Vendors added in this session are found here too; anything else is
 * not found.
 */
export function VendorDetailView({
  id,
  data,
  notFound,
}: {
  id: string;
  data: VendorsData;
  notFound: ReactNode;
}) {
  const router = useRouter();
  const live = useVendors(data);
  const v = live.vendorById.get(id);
  if (!v) return notFound;

  const meta = getPageMeta('/vendors/[id]', { name: v.name, supplies: v.supplies || v.area });
  const products = live.products.filter((p) => p.vendorId === id);
  const history = purchaseHistory(
    id,
    live.orders,
    live.receipts,
    (productId) => live.productById.get(productId)?.cost ?? 0,
    (productId) => live.productById.get(productId)?.name,
  );
  const received = history.filter((h) => h.status === 'received');
  const open = live.orders.filter((o) => o.vendorId === id && isOpenPurchase(o));
  const low = products.filter((p) => p.low).length;

  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          actions={
            <>
              <Button variant="secondary" icon={PencilSimple} href={`/vendors/new?edit=${id}`}>
                Edit
              </Button>
              <Button href={`/vendors/orders/new?vendor=${id}`}>
                <Plus size={16} weight="bold" aria-hidden />
                New purchase order
              </Button>
            </>
          }
        />
      }
    >
      <section
        aria-label="Vendor figures"
        className="mt-[3px] grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
      >
        <StatCard
          shape="kpi"
          label="Products"
          value={formatNumber(products.length)}
          footnote={low > 0 ? `${low} low on stock` : 'None low on stock'}
        />
        <StatCard
          shape="kpi"
          label="Open orders"
          value={formatNumber(open.length)}
          footnote={
            open.length > 0
              ? `Next expected ${formatDate([...open].sort((a, b) => a.expectedOn.localeCompare(b.expectedOn))[0].expectedOn, 'day')}`
              : 'Nothing on the way'
          }
        />
        <StatCard
          shape="kpi"
          label="Bought"
          value={formatINR(received.reduce((sum, h) => sum + h.amount, 0))}
          footnote={`${formatNumber(received.length)} ${received.length === 1 ? 'delivery' : 'deliveries'}`}
        />
        <StatCard
          shape="kpi"
          label="Last delivery"
          value={received[0] ? formatDate(received[0].date, 'day') : 'None'}
          footnote={received[0]?.id ?? 'Nothing received yet'}
        />
      </section>

      <div className="@container mt-3">
        <div className={DETAIL_GRID}>
          <div className={DETAIL_COLUMN}>
            <FormSection
              title="Products they provide"
              description="Buying price is what Clento pays per unit, selling price what customers pay. Open a product to change either."
            >
              <DataTable
                columns={PRODUCT_COLUMNS}
                rows={products}
                rowSize="media"
                getRowId={(p) => p.id}
                caption={`Products from ${v.name}`}
                empty={
                  <p className="text-xs">
                    No products yet. Choose {v.name} as the vendor when you add a product.
                  </p>
                }
              />
            </FormSection>

            <FormSection
              title="Purchase history"
              description="Orders and deliveries, newest first. Open one to see its lines and tracking."
            >
              <DataTable
                columns={HISTORY_COLUMNS}
                rows={history}
                rowSize="comfortable"
                getRowId={(h) => h.id}
                caption={`Purchase history with ${v.name}. Select a row to open it.`}
                onRowClick={(h) =>
                  router.push(
                    h.orderId
                      ? `/vendors?tab=orders&o=${h.orderId}`
                      : `/vendors?tab=received&r=${h.receiptId}`,
                  )
                }
                empty={<p className="text-xs">Nothing bought from them yet.</p>}
              />
            </FormSection>
          </div>

          <div className={DETAIL_COLUMN}>
            <FormSection title="Contact">
              <ContactLines
                items={[
                  { icon: UserCircle, label: 'Contact', value: v.contact },
                  {
                    icon: Phone,
                    label: 'Phone',
                    value: v.phone,
                    href: `tel:${v.phone.replace(/\s/g, '')}`,
                  },
                  {
                    icon: EnvelopeSimple,
                    label: 'Email',
                    value: v.email,
                    href: `mailto:${v.email}`,
                  },
                  { icon: MapPin, label: 'Address', value: v.address || v.area },
                ]}
              />
              {v.notes && (
                <p className="mt-4 rounded-[18px] bg-mist px-4 py-3 text-xs leading-[18px]">
                  {v.notes}
                </p>
              )}
            </FormSection>
            <FormSection title="Terms">
              <Facts
                items={[
                  { label: 'GSTIN', value: v.gstin },
                  { label: 'Payment', value: paymentTerms(v.paymentDays) },
                  {
                    label: 'Delivery time',
                    value: `About ${v.leadDays} ${v.leadDays === 1 ? 'day' : 'days'}`,
                  },
                  { label: 'Vendor since', value: formatDate(v.since, 'monthYear') },
                ]}
              />
            </FormSection>
            <VendorContracts
              vendor={v}
              contracts={data.contracts.filter((c) => c.vendorId === id)}
              nameOf={(productId) => live.productById.get(productId)?.name ?? productId}
              today={data.today}
            />
            <VendorBills vendorId={id} vendorName={v.name} today={data.today} />
          </div>
        </div>
      </div>
    </PageFrame>
  );
}
