'use client';

import { useMemo, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useSession } from '@/components/session/SessionProvider';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { cn } from '@/lib/cn';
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
    header: 'Date',
    width: '17.5%',
    render: (row) => <span className="whitespace-nowrap">{formatPlaced(row)}</span>,
  },
  {
    key: 'customerName',
    header: 'Customer',
    width: '20.4%',
    // No wrapping: narrow screens scroll the table sideways and rows stay 51px.
    render: (row) => <span className="whitespace-nowrap">{row.customerName}</span>,
  },
  {
    key: 'items',
    header: 'Items',
    width: '8.8%',
    render: (row) => (
      <span className="whitespace-nowrap tabular-nums">
        {`${formatNumber(row.itemCount)} ${row.itemCount === 1 ? 'item' : 'items'}`}
      </span>
    ),
  },
  {
    key: 'payment',
    header: 'Payment',
    width: '13.3%',
    render: (row) => (
      <Chip dot variant={PAYMENT_CHIP[row.payment].variant}>
        {PAYMENT_CHIP[row.payment].label}
      </Chip>
    ),
  },
  {
    key: 'status',
    header: 'Fulfilment',
    render: (row) => (
      <Chip dot variant={STATUS_CHIP[row.status].variant}>
        {STATUS_CHIP[row.status].label}
      </Chip>
    ),
  },
  {
    key: 'total',
    header: 'Total',
    width: '11.3%',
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

/**
 * The orders list. Selection is local to this table and starts empty; the page remounts it
 * (key) when the rows change, so a new page or filter never keeps a hidden selection.
 * Orders packed in this session show as Packed. TODO(overlays): bulk actions act on the
 * selection.
 */
export function OrderTable({ rows, caption, empty }: OrderTableProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const { changes } = useSession();
  const live = useMemo(
    () => rows.map((row) => (changes.packed[row.id] ? { ...row, status: 'packed' as const } : row)),
    [rows, changes.packed],
  );
  return (
    <DataTable
      fill
      columns={COLUMNS}
      rows={live}
      getRowId={(row) => String(row.id)}
      getRowLabel={(row) => `order ${row.ref}`}
      caption={caption}
      selectable
      selectedIds={selected}
      onSelectionChange={setSelected}
      empty={empty}
    />
  );
}
