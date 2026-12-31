'use client';

import type { ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CaretRight } from '@phosphor-icons/react/ssr';
import { TextLink } from '@/components/detail/parts';
import { ListEmptyState } from '@/components/list/ListEmptyState';
import { ListSearch } from '@/components/list/ListSearch';
import { ListToolbar } from '@/components/list/ListToolbar';
import { Pagination } from '@/components/list/Pagination';
import { useSession } from '@/components/session/SessionProvider';
import { Card } from '@/components/ui/Card';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { isOpenPurchase, purchaseHistory, vendorMatches } from '@/lib/data/purchaseRules';
import { formatDate, formatINR, formatNumber } from '@/lib/format';
import { hrefWith, paginate, pageSlice, parsePage, parseQuery } from '@/lib/list';
import type { Vendor } from '@/types/vendor';
import type { LiveVendors } from './useVendors';

const PATH = '/vendors';
const PAGE_SIZE = 8;

interface Row {
  vendor: Vendor;
  products: number;
  low: number;
  open: number;
  bought: number;
  last: string | null;
}

/** Vendor details: one row per vendor, opening their page. URL state: ?q= and ?page=. */
export function VendorList({
  live,
  noDataIllustration,
}: {
  live: LiveVendors;
  noDataIllustration: ReactNode;
}) {
  const params = useSearchParams();
  const router = useRouter();
  const { freshId } = useSession();
  const q = parseQuery(params.get('q') ?? undefined);
  const searchParams = Object.fromEntries(params.entries());

  const matching = live.vendors.filter((v) => vendorMatches(v, q));
  const info = paginate(matching.length, parsePage(params.get('page') ?? undefined), PAGE_SIZE);
  const rows = pageSlice(matching, info).map((vendor): Row => {
    const products = live.products.filter((p) => p.vendorId === vendor.id);
    const received = purchaseHistory(
      vendor.id,
      live.orders,
      live.receipts,
      (id) => live.productById.get(id)?.cost ?? 0,
      (id) => live.productById.get(id)?.name,
    ).filter((h) => h.status === 'received');
    return {
      vendor,
      products: products.length,
      low: products.filter((p) => p.low).length,
      open: live.orders.filter((o) => o.vendorId === vendor.id && isOpenPurchase(o)).length,
      bought: received.reduce((sum, h) => sum + h.amount, 0),
      last: received[0]?.date ?? null,
    };
  });

  const columns: DataTableColumn<Row>[] = [
    {
      key: 'vendor',
      header: 'Vendor',
      render: ({ vendor }) => (
        <span className="block min-w-0">
          <TextLink href={`${PATH}/${vendor.id}`} quiet>
            {vendor.name}
          </TextLink>
          <span className="block text-[11px] text-muted">{vendor.area}</span>
        </span>
      ),
    },
    {
      key: 'contact',
      phone: 'plain',
      header: 'Contact',
      width: '19%',
      render: ({ vendor }) => (
        <span className="block">
          {vendor.contact}
          <span className="block text-[11px] whitespace-nowrap text-muted phone:ml-1.5 phone:inline">
            {vendor.phone}
          </span>
        </span>
      ),
    },
    {
      key: 'products',
      phone: 'field',
      header: 'Products',
      width: '12%',
      render: ({ products, low }) => (
        <span className="whitespace-nowrap">
          {formatNumber(products)}
          {low > 0 && <span className="text-status-amber">{` · ${low} low`}</span>}
        </span>
      ),
    },
    {
      key: 'open',
      phone: 'field',
      header: 'Open orders',
      width: '12%',
      numeric: true,
      render: ({ open }) => formatNumber(open),
    },
    {
      key: 'bought',
      phone: 'field',
      header: 'Bought',
      width: '12%',
      numeric: true,
      render: ({ bought }) => formatINR(bought),
    },
    {
      key: 'last',
      phone: 'field',
      hideBelow: 740,
      header: 'Last delivery',
      width: '13%',
      render: ({ last }) =>
        last ? (
          <span className="whitespace-nowrap">{formatDate(last, 'day')}</span>
        ) : (
          <span className="text-muted">None yet</span>
        ),
    },
    {
      key: 'open-page',
      phone: 'hide',
      header: (
        <span className="relative">
          <span className="sr-only">Open</span>
        </span>
      ),
      width: '40px',
      align: 'right',
      render: () => (
        <CaretRight size={14} weight="bold" aria-hidden className="ml-auto text-muted" />
      ),
    },
  ];

  return (
    <Card fill as="section" aria-label="Vendor details" className="mt-3 min-w-0 pb-[28px]">
      <ListToolbar
        grow
        search={
          <ListSearch
            surface="card"
            value={q}
            placeholder="Search vendor, area, contact or what they supply"
            label="Search vendors"
            className="min-w-[200px] flex-1"
          />
        }
      />
      <DataTable
        fill
        className="mt-[7px]"
        columns={columns}
        rows={rows}
        rowSize="airy"
        freshId={freshId}
        getRowId={({ vendor }) => vendor.id}
        caption={`Vendors, page ${info.page} of ${info.pageCount}. Select a row to open the vendor.`}
        onRowClick={({ vendor }) => router.push(`${PATH}/${vendor.id}`)}
        empty={
          <ListEmptyState
            noun="vendors"
            query={q}
            clearSearch={{ href: hrefWith(PATH, searchParams, { q: null, page: null }) }}
            filtered={false}
            hasData={live.vendors.length > 0}
            noData={{
              description: 'Add who you buy from to place orders with them.',
              illustration: noDataIllustration,
            }}
          />
        }
      />
      <Pagination
        className="mt-2.5 pr-[2px]"
        noun="vendors"
        pathname={PATH}
        searchParams={searchParams}
        info={info}
      />
    </Card>
  );
}
