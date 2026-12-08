import type { ReactNode } from 'react';
import { Chip, type ChipVariant } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { formatINR, formatTime } from '@/lib/format';
import type { BookingRow, BookingStatus } from '@/types/booking';
import { BookingStaff } from './BookingStaff';
import { CHECK_IN_LABELS, DAY_LABELS } from './labels';

/* Same chip language as 07-orders: dark for what needs action, accent for done. */
const STATUS_CHIP: Record<BookingStatus, { variant: ChipVariant; label: string }> = {
  new: { variant: 'dark', label: 'New' },
  assigned: { variant: 'neutral', label: 'Assigned' },
  'in-progress': { variant: 'neutral', label: 'In progress' },
  completed: { variant: 'accent', label: 'Completed' },
};

const COLUMNS: DataTableColumn<BookingRow>[] = [
  {
    key: 'ref',
    header: 'Booking',
    render: (row) => <span className="font-semibold whitespace-nowrap">{row.ref}</span>,
  },
  {
    key: 'customer',
    header: 'Customer',
    render: (row) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{row.customerName}</span>
        <span className="truncate text-[11px] text-muted">{row.area}</span>
      </span>
    ),
  },
  { key: 'service', header: 'Service', render: (row) => row.serviceLabel },
  {
    key: 'time',
    header: 'Time',
    render: (row) => (
      <span className="whitespace-nowrap">{`${DAY_LABELS[row.day]}, ${formatTime(row.startTime)}`}</span>
    ),
  },
  {
    key: 'staff',
    header: 'Staff',
    render: (row) =>
      row.staff.length > 0 ? (
        <BookingStaff staff={row.staff} />
      ) : (
        <span className="text-muted">None</span>
      ),
  },
  {
    key: 'status',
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
  { key: 'amount', header: 'Amount', numeric: true, render: (row) => formatINR(row.amount) },
];

interface BookingTableProps {
  rows: BookingRow[];
  caption: string;
  /** Shown in place of the rows when there are none (an EmptyState). */
  empty: ReactNode;
}

/*
 * List view table. Presentational: paging and filters come from the URL via the page.
 * TODO(overlays): open the booking detail overlay on row click once it exists.
 */
export function BookingTable({ rows, caption, empty }: BookingTableProps) {
  return (
    <DataTable
      fill
      columns={COLUMNS}
      rows={rows}
      getRowId={(row) => row.id}
      caption={caption}
      empty={empty}
    />
  );
}
