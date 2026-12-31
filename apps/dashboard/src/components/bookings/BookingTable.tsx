'use client';

import type { ReactNode } from 'react';
import { useSession } from '@/components/session/SessionProvider';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { formatINR, formatTime } from '@/lib/format';
import type { BookingRow } from '@/types/booking';
import { BookingStaff } from './BookingStaff';
import { CHECK_IN_LABELS, DAY_LABELS, STATUS_CHIP } from './labels';

const COLUMNS: DataTableColumn<BookingRow>[] = [
  {
    key: 'ref',
    phone: 'plain',
    header: 'Booking',
    render: (row) => <span className="font-semibold whitespace-nowrap">{row.ref}</span>,
  },
  {
    key: 'customer',
    phone: 'title',
    header: 'Customer',
    render: (row) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate phone:font-semibold">{row.customerName}</span>
        <span className="truncate text-[11px] text-muted">{row.area}</span>
      </span>
    ),
  },
  {
    key: 'service',
    hideBelow: 740,
    phone: 'plain',
    header: 'Service',
    render: (row) => row.serviceLabel,
  },
  {
    key: 'time',
    phone: 'plain',
    header: 'Time',
    render: (row) => (
      <span className="whitespace-nowrap">{`${DAY_LABELS[row.day]}, ${formatTime(row.startTime)}`}</span>
    ),
  },
  {
    key: 'staff',
    phone: 'end',
    header: 'Staff',
    render: (row) =>
      row.staff.length > 0 ? (
        <BookingStaff staff={row.staff} />
      ) : (
        <span className="text-muted">
          <span className="phone:hidden">None</span>
          <span className="hidden phone:inline">No staff yet</span>
        </span>
      ),
  },
  {
    key: 'status',
    phone: 'foot',
    header: 'Status',
    render: (row) => {
      const chip = STATUS_CHIP[row.status];
      let note: ReactNode = null;
      if (row.urgent) note = <Chip variant="dark">Urgent</Chip>;
      else if (row.status === 'in-progress' && row.checkIn === 'on-the-way')
        note = <Chip>{CHECK_IN_LABELS['on-the-way']}</Chip>;
      return (
        <span className="flex items-center gap-1.5">
          <Chip variant={chip.variant} dot>
            {chip.label}
          </Chip>
          {note}
        </span>
      );
    },
  },
  {
    key: 'amount',
    phone: 'aside',
    header: 'Amount',
    numeric: true,
    render: (row) => formatINR(row.amount),
  },
];

interface BookingTableProps {
  rows: BookingRow[];
  caption: string;
  /** Shown in place of the rows when there are none (an EmptyState). */
  empty: ReactNode;
  onOpen: (id: string) => void;
}

/*
 * List view table. Presentational: paging and filters come from the URL via the page.
 * Click a row or press Enter on it to open the booking's details.
 */
export function BookingTable({ rows, caption, empty, onOpen }: BookingTableProps) {
  const { freshId } = useSession();
  return (
    <DataTable
      fill
      columns={COLUMNS}
      rows={rows}
      getRowId={(row) => row.id}
      freshId={freshId}
      onRowClick={(row) => onOpen(row.id)}
      caption={caption}
      empty={empty}
    />
  );
}
