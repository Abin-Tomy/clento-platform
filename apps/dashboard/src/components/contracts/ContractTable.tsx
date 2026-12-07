import type { ReactNode } from 'react';
import { Chip, type ChipVariant } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { formatDate, formatINR } from '@/lib/format';
import type { ContractRow, ContractStatus } from '@/types/contract';

export const STATUS_CHIP: Record<ContractStatus, { variant: ChipVariant; label: string }> = {
  active: { variant: 'accent', label: 'Active' },
  renewing: { variant: 'neutral', label: 'Renewing' },
  draft: { variant: 'neutral', label: 'Draft' },
  expired: { variant: 'dark', label: 'Expired' },
};

/* Column widths measured in 13-contracts (1242px table). */
const COLUMNS: DataTableColumn<ContractRow>[] = [
  {
    key: 'id',
    header: 'Contract',
    width: '9.8%',
    render: (row) => <span className="font-bold whitespace-nowrap">{row.id}</span>,
  },
  {
    key: 'customer',
    header: 'Customer',
    width: '17%',
    render: (row) => <span className="whitespace-nowrap">{row.customerName}</span>,
  },
  { key: 'scope', header: 'Scope', render: (row) => row.scope },
  {
    key: 'start',
    header: 'Start',
    width: '10.5%',
    render: (row) => <span className="whitespace-nowrap">{formatDate(row.start)}</span>,
  },
  {
    key: 'end',
    header: 'End',
    width: '11%',
    render: (row) => <span className="whitespace-nowrap">{formatDate(row.end)}</span>,
  },
  {
    key: 'status',
    header: 'Status',
    width: '13%',
    render: (row) => (
      <Chip dot variant={STATUS_CHIP[row.status].variant}>
        {STATUS_CHIP[row.status].label}
      </Chip>
    ),
  },
  {
    key: 'monthly',
    header: 'Monthly value',
    width: '12%',
    numeric: true,
    render: (row) => <span className="font-semibold">{formatINR(row.monthly)}</span>,
  },
];

/** Contracts list (13). No row action yet: there is no contract detail screen. */
export function ContractTable({
  rows,
  caption,
  empty,
}: {
  rows: ContractRow[];
  caption: string;
  empty: ReactNode;
}) {
  return (
    <DataTable
      fill
      className="mt-[9px]"
      columns={COLUMNS}
      rows={rows}
      rowSize="tight"
      getRowId={(row) => row.id}
      caption={caption}
      empty={empty}
    />
  );
}
