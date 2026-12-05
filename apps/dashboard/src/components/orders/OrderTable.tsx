'use client';

import { useState, type ReactNode } from 'react';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { formatINR, formatNumber } from '@/lib/format';
import type { OrderRow } from '@/types/order';
import { PAYMENT_CHIP, STATUS_CHIP, formatPlaced } from './labels';

/* Column widths measured in 07-orders (1059px table after the 48px checkbox column). */
const COLUMNS: DataTableColumn<OrderRow>[] = [
  {
    key: 'ref',
    header: 'Order',
    width: '8.1%',
    render: (row) => <span className="font-semibold whitespace-nowrap">{row.ref}</span>,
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
 * TODO(overlays): row click opens the order detail (08); bulk actions act on the selection.
 */
export function OrderTable({ rows, caption, empty }: OrderTableProps) {
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <DataTable
      columns={COLUMNS}
      rows={rows}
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
