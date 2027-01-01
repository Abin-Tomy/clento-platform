'use client';

import type { ReactNode } from 'react';
import { useSelectedRow } from '@/components/list/useSelectedRow';
import { Avatar, type AvatarTone } from '@/components/ui/Avatar';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { INDUSTRY_LABELS } from '@/lib/data/industryRules';
import { formatINR, formatNumber } from '@/lib/format';
import type { CustomerRow } from '@/types/customer';
import { KIND_LABELS } from './labels';
import { useCustomerParts } from './useCustomerParts';

/** 14: avatar fills cycle ink, grey, light. */
const TONES: AvatarTone[] = ['ink', 'navy', 'mist'];

/* Column widths measured in 14-customers (770px table). */
const COLUMNS: DataTableColumn<CustomerRow>[] = [
  {
    key: 'name',
    header: 'Customer',
    render: (row) => (
      <span className="flex items-center gap-2.5">
        <Avatar
          name={row.name}
          size={32}
          tone={TONES[Number(row.id.slice(4)) % TONES.length]}
          aria-hidden
        />
        <span>
          <span className="block leading-4 font-semibold whitespace-nowrap">{row.name}</span>
          <span className="block text-[11px] leading-[14px] font-normal text-muted">
            {INDUSTRY_LABELS[row.industry]}
          </span>
        </span>
      </span>
    ),
  },
  {
    key: 'area',
    phone: 'plain',
    header: 'Area',
    width: '17%',
    render: (row) => <span className="whitespace-nowrap">{row.area}</span>,
  },
  {
    key: 'kind',
    phone: 'end',
    header: 'Type',
    width: '19%',
    render: (row) => (
      <Chip dot variant="neutral">
        {KIND_LABELS[row.kind]}
      </Chip>
    ),
  },
  {
    key: 'orders',
    phone: 'field',
    header: 'Orders',
    width: '11%',
    numeric: true,
    render: (row) => formatNumber(row.orders),
  },
  {
    key: 'spent',
    phone: 'aside',
    header: 'Spent',
    width: '11%',
    numeric: true,
    render: (row) => formatINR(row.spent, { compact: true }),
  },
];
/** Orders and money: for sales. */
const SALES_COLUMNS = ['orders', 'spent'];

/** In their place for someone whose role is the calls. */
const CALL_COLUMN: DataTableColumn<CustomerRow> = {
  key: 'phone',
  phone: 'plain',
  header: 'Phone',
  width: '22%',
  render: (row) => <span className="whitespace-nowrap">{row.phone ?? 'Not given'}</span>,
};

export interface CustomerTableProps {
  rows: CustomerRow[];
  /** The customer in the panel (from ?c=, or the first row). */
  selectedId: string | null;
  caption: string;
  empty: ReactNode;
  /** A row was picked, even the one already shown: opens its sheet on phones. */
  onOpen: () => void;
}

/** Customers list (14). Click a row or press Enter on it to show it in the panel (?c=). */
export function CustomerTable({ rows, selectedId, caption, empty, onOpen }: CustomerTableProps) {
  const { active, select } = useSelectedRow('c', selectedId);
  const { sales, calls } = useCustomerParts();
  const columns = sales
    ? COLUMNS
    : [...COLUMNS.filter((c) => !SALES_COLUMNS.includes(c.key)), ...(calls ? [CALL_COLUMN] : [])];
  return (
    <DataTable
      fill
      className="mt-[7px]"
      columns={columns}
      rows={rows}
      rowSize="airy"
      getRowId={(row) => row.id}
      caption={caption}
      onRowClick={(row) => {
        select(row.id);
        onOpen();
      }}
      activeId={active}
      empty={empty}
    />
  );
}
