'use client';

import type { ReactNode } from 'react';
import { useSession } from '@/components/session/SessionProvider';
import { Chip, type ChipVariant } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { TableCell } from '@/components/ui/TableCell';
import { cn } from '@/lib/cn';
import { formatINR, formatNumber } from '@/lib/format';
import type { ProductRow, ProductStatus } from '@/types/product';

const STATUS_CHIP: Record<ProductStatus, { label: string; variant: ChipVariant }> = {
  active: { label: 'Active', variant: 'accent' },
  draft: { label: 'Draft', variant: 'neutral' },
  archived: { label: 'Archived', variant: 'neutral' },
};

/*
 * Column widths measured in 09-products, as shares of the whole 1241px table. The product
 * column starts 13px further in than the other tables' first column (text at x 213, not 200).
 */
const COLUMNS: DataTableColumn<ProductRow>[] = [
  {
    key: 'product',
    header: <span className="pl-[13px]">Product</span>,
    width: '28.6%',
    render: (row) => (
      <span className="block pl-[13px] phone:pl-0">
        <TableCell.Product
          title={row.name}
          subtitle={row.detail}
          imageSrc={row.image}
          href={`/products/${row.id}`}
        />
      </span>
    ),
  },
  {
    key: 'status',
    phone: 'plain',
    header: 'Status',
    width: '12.3%',
    render: (row) => (
      <Chip dot variant={STATUS_CHIP[row.status].variant}>
        {STATUS_CHIP[row.status].label}
      </Chip>
    ),
  },
  {
    key: 'inventory',
    phone: 'plain',
    header: 'Inventory',
    width: '12.8%',
    // 09 keeps this column left-aligned; low stock is in the muted colour.
    render: (row) => (
      <span className={cn('whitespace-nowrap tabular-nums', row.low && 'text-muted')}>
        {`${formatNumber(row.stock)} in stock`}
        {row.low && <span className="sr-only">, below reorder level</span>}
      </span>
    ),
  },
  {
    key: 'category',
    phone: 'plain',
    header: 'Category',
    width: '14.3%',
    render: (row) => <span className="whitespace-nowrap">{row.category}</span>,
  },
  {
    key: 'vendor',
    hideBelow: 740,
    phone: 'hide',
    header: 'Vendor',
    width: '19%',
    render: (row) => <span className="whitespace-nowrap">{row.vendor}</span>,
  },
  {
    key: 'price',
    phone: 'aside',
    header: 'Price',
    numeric: true,
    render: (row) => formatINR(row.price),
  },
];

export interface ProductTableProps {
  rows: ProductRow[];
  caption: string;
  /** Shown in place of the rows when there are none (an EmptyState from the server page). */
  empty: ReactNode;
}

/** The products list. Rows already carry this session's changes. */
export function ProductTable({ rows, caption, empty }: ProductTableProps) {
  const { freshId } = useSession();
  return (
    <DataTable
      fill
      className="mt-2.5"
      columns={COLUMNS}
      rows={rows}
      rowSize="media"
      getRowId={(row) => row.id}
      getRowLabel={(row) => row.name}
      freshId={freshId}
      caption={caption}
      empty={empty}
    />
  );
}
