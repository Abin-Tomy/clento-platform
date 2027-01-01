'use client';

import type { ReactNode } from 'react';
import { Images } from '@phosphor-icons/react/ssr';
import { TextLink } from '@/components/detail/parts';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { formatDate, formatNumber, formatTime } from '@/lib/format';
import type { StaffShift } from '@/types/staff';
import { hasPhotos, type PhotoShift } from './WorkPhotos';
import { SHIFT_CHIP } from './labels';

/** Whose shift it is, where the table holds several people. */
export interface ShiftPerson {
  name: string;
  href: string | null;
}

/** Shifts with their section, place, status and pictures: on a person's page and a customer's. */
export function ShiftTable<T extends StaffShift>({
  shifts,
  personOf,
  caption,
  empty,
  onPhotos,
}: {
  shifts: T[];
  /** Adds a Who column. */
  personOf?: (shift: T) => ShiftPerson;
  caption: string;
  empty: ReactNode;
  onPhotos: (shift: PhotoShift) => void;
}) {
  const columns: DataTableColumn<T>[] = [
    {
      key: 'date',
      header: 'Shift',
      width: personOf ? '20%' : '24%',
      render: (s) => (
        <span className="block whitespace-nowrap">
          <span className="block font-semibold">
            {formatDate(s.date, 'day')}, {s.name.toLowerCase()}
          </span>
          <span className="block text-[11px] font-normal text-muted">
            {formatTime(s.start)} to {formatTime(s.end)}
          </span>
        </span>
      ),
    },
    ...(personOf
      ? [
          {
            key: 'person',
            phone: 'plain',
            header: 'Who',
            width: '18%',
            render: (s) => {
              const { name, href } = personOf(s);
              return href ? (
                <TextLink href={href} quiet>
                  {name}
                </TextLink>
              ) : (
                <span className="font-semibold">{name}</span>
              );
            },
          } satisfies DataTableColumn<T>,
        ]
      : []),
    { key: 'section', phone: 'plain', header: 'Section', width: '16%', render: (s) => s.section },
    {
      key: 'place',
      phone: 'plain',
      header: 'Where',
      render: (s) => (
        <span className="block">
          {s.place}
          <span className="block text-[11px] text-muted">
            {s.byCustomer ? 'Given in the customer app' : 'Given by Clento'}
          </span>
        </span>
      ),
    },
    {
      key: 'state',
      phone: 'aside',
      header: 'Status',
      width: personOf ? '13%' : '15%',
      render: (s) => (
        <Chip dot variant={SHIFT_CHIP[s.state].variant}>
          {SHIFT_CHIP[s.state].label}
        </Chip>
      ),
    },
    {
      key: 'photos',
      phone: 'end',
      header: 'Photos',
      width: personOf ? '12%' : '14%',
      render: (s) =>
        hasPhotos(s) ? (
          <Button
            size="sm"
            variant="ghost"
            icon={Images}
            className="-ml-3.5 phone:ml-0"
            onClick={() => onPhotos(s)}
          >
            View
            <span className="sr-only">
              {' '}
              photos of {formatDate(s.date, 'day')}, {s.section}
              {personOf && `, ${personOf(s).name}`}
            </span>
          </Button>
        ) : (
          <span className="text-muted">
            None<span className="hidden phone:inline"> taken</span>
          </span>
        ),
    },
  ];
  return (
    <DataTable
      columns={columns}
      rows={shifts}
      rowSize="airy"
      getRowId={(s) => s.id}
      caption={caption}
      empty={empty}
    />
  );
}

/** How many finished shifts each section had, the most first. */
export function SectionCounts({ shifts }: { shifts: StaffShift[] }) {
  const done = shifts.filter((s) => s.state === 'done');
  const sections = [...new Set(done.map((s) => s.section))]
    .map((section) => ({ section, count: done.filter((s) => s.section === section).length }))
    .sort((a, b) => b.count - a.count);
  if (sections.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Sections worked in">
      {sections.map(({ section, count }) => (
        <li
          key={section}
          className="flex h-7 items-center gap-1.5 rounded-full bg-mist px-3 text-xs font-semibold"
        >
          {section}
          <span className="font-normal text-muted">
            {formatNumber(count)}
            <span className="sr-only"> {count === 1 ? 'shift' : 'shifts'}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
