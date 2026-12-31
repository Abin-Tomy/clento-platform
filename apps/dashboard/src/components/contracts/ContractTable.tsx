'use client';

import type { ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { TextLink } from '@/components/detail/parts';
import { useSession } from '@/components/session/SessionProvider';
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
    render: (row) => (
      <TextLink href={`/contracts/${row.id}`} quiet className="font-bold whitespace-nowrap">
        {row.id}
      </TextLink>
    ),
  },
  {
    key: 'customer',
    phone: 'plain',
    header: 'Customer',
    width: '17%',
    render: (row) => <span className="whitespace-nowrap">{row.customerName}</span>,
  },
  { key: 'scope', phone: 'plain', header: 'Scope', render: (row) => row.scope },
  {
    key: 'start',
    phone: 'field',
    header: 'Start',
    width: '10.5%',
    render: (row) => <span className="whitespace-nowrap">{formatDate(row.start)}</span>,
  },
  {
    key: 'end',
    phone: 'field',
    header: 'End',
    width: '11%',
    render: (row) => <span className="whitespace-nowrap">{formatDate(row.end)}</span>,
  },
  {
    key: 'status',
    phone: 'end',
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
    phone: 'aside',
    header: 'Monthly value',
    width: '12%',
    numeric: true,
    render: (row) => <span className="font-semibold">{formatINR(row.monthly)}</span>,
  },
];

/** Contracts list (13). A row opens the contract's page. */
export function ContractTable({
  rows,
  caption,
  empty,
}: {
  rows: ContractRow[];
  caption: string;
  empty: ReactNode;
}) {
  const router = useRouter();
  const { freshId } = useSession();
  return (
    <DataTable
      fill
      className="mt-[9px]"
      columns={COLUMNS}
      rows={rows}
      rowSize="tight"
      getRowId={(row) => row.id}
      freshId={freshId}
      caption={caption}
      onRowClick={(row) => router.push(`/contracts/${row.id}`)}
      empty={empty}
    />
  );
}
