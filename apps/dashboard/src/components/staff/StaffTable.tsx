'use client';

import type { ReactNode } from 'react';
import { Star } from '@phosphor-icons/react/ssr';
import { useSelectedRow } from '@/components/list/useSelectedRow';
import { Avatar, type AvatarTone } from '@/components/ui/Avatar';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import type { StaffRow } from '@/types/staff';
import { STATUS_CHIP } from './labels';

/** 15: avatar fills cycle ink, grey, light. */
const TONES: AvatarTone[] = ['ink', 'graphite', 'mist'];

/* Column widths measured in 15-staff (790px table). */
const COLUMNS: DataTableColumn<StaffRow>[] = [
  {
    key: 'name',
    header: 'Staff',
    render: (row) => (
      <span className="flex items-center gap-2.5">
        <Avatar
          name={row.name}
          size={32}
          tone={TONES[Number(row.id.slice(4)) % TONES.length]}
          aria-hidden
        />
        <span className="font-semibold whitespace-nowrap">{row.name}</span>
      </span>
    ),
  },
  {
    key: 'role',
    header: 'Role',
    width: '16%',
    render: (row) => <span className="whitespace-nowrap">{row.role}</span>,
  },
  {
    key: 'site',
    header: 'Current site',
    width: '22%',
    render: (row) => (
      <span className={row.siteId ? 'whitespace-nowrap' : 'whitespace-nowrap text-muted'}>
        {row.siteName}
      </span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    width: '16%',
    render: (row) => (
      <Chip dot variant={STATUS_CHIP[row.status].variant}>
        {STATUS_CHIP[row.status].label}
      </Chip>
    ),
  },
  {
    key: 'attendance',
    header: 'Attendance',
    width: '14%',
    render: (row) => <span className="tabular-nums">{row.attendance}%</span>,
  },
  {
    key: 'rating',
    header: 'Rating',
    width: '9%',
    render: (row) => (
      <span className="inline-flex items-center gap-1 tabular-nums">
        <Star size={13} weight="fill" aria-hidden className="text-status-amber" />
        <span className="sr-only">Rated </span>
        {row.rating.toFixed(1)}
      </span>
    ),
  },
];

export interface StaffTableProps {
  rows: StaffRow[];
  selectedId: string | null;
  caption: string;
  empty: ReactNode;
}

/** Staff list (15). Click a row or press Enter on it to show it in the panel (?s=). */
export function StaffTable({ rows, selectedId, caption, empty }: StaffTableProps) {
  const { active, select } = useSelectedRow('s', selectedId);
  return (
    <DataTable
      fill
      className="mt-[7px]"
      columns={COLUMNS}
      rows={rows}
      rowSize="airy"
      getRowId={(row) => row.id}
      caption={caption}
      onRowClick={(row) => select(row.id)}
      activeId={active}
      empty={empty}
    />
  );
}
