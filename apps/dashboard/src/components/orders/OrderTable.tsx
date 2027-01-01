'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useSession } from '@/components/session/SessionProvider';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { cn } from '@/lib/cn';
import { PAYMENT_METHOD_LABELS } from '@/lib/data/orderRules';
import { formatINR, formatNumber } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';
import type { OrderRow } from '@/types/order';
import { PAYMENT_CHIP, STATUS_CHIP, formatPlaced } from './labels';

/* Column widths measured in 07-orders (1059px table after the 48px checkbox column). */
const COLUMNS: DataTableColumn<OrderRow>[] = [
  {
    key: 'ref',
    header: 'Order',
    width: '8.1%',
    // Only the number is a link to the order (08), not the whole row.
    render: (row) => (
      <Link
        href={`/orders/${row.id}`}
        className={cn(
          'rounded-sm font-semibold whitespace-nowrap hover:underline hover:underline-offset-2',
          FOCUS_RING,
        )}
      >
        {row.ref}
      </Link>
    ),
  },
  {
    key: 'placed',
    phone: 'plain',
    header: 'Date',
    width: '15%',
    render: (row) => <span className="whitespace-nowrap">{formatPlaced(row)}</span>,
  },
  {
    key: 'customerName',
    phone: 'plain',
    header: 'Customer',
    width: '19%',
    // No wrapping: narrow screens scroll the table sideways and rows stay 51px.
    render: (row) => <span className="whitespace-nowrap">{row.customerName}</span>,
  },
  {
    key: 'items',
    hideBelow: 680,
    phone: 'plain',
    header: 'Items',
    width: '8%',
    render: (row) => (
      <span className="whitespace-nowrap tabular-nums">
        {`${formatNumber(row.itemCount)} ${row.itemCount === 1 ? 'item' : 'items'}`}
      </span>
    ),
  },
  {
    key: 'method',
    phone: 'plain',
    hideBelow: 840,
    header: 'Type',
    width: '11.5%',
    render: (row) => <span className="whitespace-nowrap">{PAYMENT_METHOD_LABELS[row.method]}</span>,
  },
  {
    key: 'payment',
    phone: 'foot',
    header: 'Payment',
    width: '12%',
    render: (row) => (
      <Chip dot variant={PAYMENT_CHIP[row.payment].variant}>
        {PAYMENT_CHIP[row.payment].label}
      </Chip>
    ),
  },
  {
    key: 'status',
    phone: 'foot',
    header: 'Fulfilment',
    render: (row) => (
      <Chip dot variant={STATUS_CHIP[row.status].variant}>
        {STATUS_CHIP[row.status].label}
      </Chip>
    ),
  },
  {
    key: 'total',
    phone: 'aside',
    header: 'Total',
    width: '10%',
    numeric: true,
    render: (row) => formatINR(row.total),
  },
];

export interface OrderTableProps {
  rows: OrderRow[];
  caption: string;
  /** Shown in place of the rows when there are none (an EmptyState from the server page). */
  empty: ReactNode;
}

/** The orders list. Rows already carry this session's changes (packed, created). */
export function OrderTable({ rows, caption, empty }: OrderTableProps) {
  const { freshId } = useSession();
  return (
    <DataTable
      fill
      columns={COLUMNS}
      rows={rows}
      getRowId={(row) => String(row.id)}
      getRowLabel={(row) => `order ${row.ref}`}
      freshId={freshId}
      caption={caption}
      empty={empty}
    />
  );
}
