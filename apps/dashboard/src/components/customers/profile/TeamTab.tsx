'use client';

import { PageLink } from '@/components/session/PageLink';
import { FormSection } from '@/components/form/FormSection';
import { WEEK_LABELS } from '@/components/staff/labels';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { StatCard } from '@/components/ui/StatCard';
import { cn } from '@/lib/cn';
import { percent } from '@/lib/data/customerAppRules';
import { formatNumber, formatTime } from '@/lib/format';
import type { AttendanceDay } from '@/types/staff';
import type { TeamPerson } from '@/types/customerApp';
import { TeamShifts } from './TeamShifts';
import type { LiveCustomer } from './useCustomerPage';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const DOT: Record<AttendanceDay, string> = {
  present: 'bg-bar',
  absent: 'border border-control-border bg-surface',
  off: 'bg-chip',
  before: 'border border-dashed border-control-border',
};

const nameCell = (p: TeamPerson) => (
  <span className="block">
    {p.href ? (
      <PageLink href={p.href} quiet>
        {p.name}
      </PageLink>
    ) : (
      <span className="font-semibold">{p.name}</span>
    )}
    <span className="block text-[11px] font-normal text-muted">
      {p.role} · {p.employer === 'clento' ? 'Clento' : 'Their own'}
    </span>
  </span>
);

const today = (p: TeamPerson): { label: string; variant: 'success' | 'neutral' | 'danger' } =>
  p.checkedIn
    ? { label: `In at ${formatTime(p.checkedIn)}`, variant: 'success' }
    : p.week.at(-1) === 'absent'
      ? { label: 'Absent', variant: 'danger' }
      : p.week.at(-1) === 'off'
        ? { label: 'Off day', variant: 'neutral' }
        : { label: 'Not in yet', variant: 'neutral' };

const ATTENDANCE: DataTableColumn<TeamPerson>[] = [
  { key: 'name', header: 'Name', render: nameCell },
  {
    key: 'shift',
    phone: 'plain',
    header: 'Shift',
    width: '22%',
    render: (p) => (
      <span className="whitespace-nowrap">
        {formatTime(p.shiftStart)} to {formatTime(p.shiftEnd)}
      </span>
    ),
  },
  {
    key: 'today',
    phone: 'aside',
    header: 'Today',
    width: '18%',
    render: (p) => {
      const t = today(p);
      return (
        <Chip dot variant={t.variant}>
          {t.label}
        </Chip>
      );
    },
  },
  {
    key: 'week',
    phone: 'plain',
    header: 'This week',
    width: '17%',
    render: (p) => (
      <span className="flex gap-1">
        {p.week.map((d, i) => (
          <span key={DAYS[i]} className={cn('size-4 rounded-[5px]', DOT[d])}>
            <span className="sr-only">
              {DAYS[i]}: {WEEK_LABELS[d]}.
            </span>
          </span>
        ))}
      </span>
    ),
  },
  {
    key: 'attendance',
    phone: 'field',
    header: '30 days',
    width: '11%',
    numeric: true,
    render: (p) => `${p.attendance}%`,
  },
];

const PERFORMANCE: DataTableColumn<TeamPerson>[] = [
  { key: 'name', header: 'Name', render: nameCell },
  {
    key: 'done',
    phone: 'field',
    header: 'Tasks done',
    width: '15%',
    numeric: true,
    render: (p) => formatNumber(p.done),
  },
  {
    key: 'onTime',
    phone: 'field',
    header: 'On time',
    width: '15%',
    numeric: true,
    render: (p) => {
      const share = percent(p.onTime, p.done);
      return share === null ? <span className="text-muted">None yet</span> : `${share}%`;
    },
  },
  {
    key: 'redone',
    phone: 'field',
    header: 'Sent back',
    width: '15%',
    numeric: true,
    render: (p) => formatNumber(p.redone),
  },
  {
    key: 'rating',
    phone: 'aside',
    header: 'Rating',
    width: '13%',
    numeric: true,
    render: (p) => <span className="font-semibold">{p.rating.toFixed(1)}</span>,
  },
];

/** Who cleans at this customer, Clento's people and their own: attendance, shifts and work. */
export function TeamTab({ live }: { live: LiveCustomer }) {
  const { team, customer } = live;
  const inNow = team.filter((p) => p.checkedIn !== null).length;
  const clento = team.filter((p) => p.employer === 'clento').length;
  const attendance = team.length
    ? Math.round(team.reduce((sum, p) => sum + p.attendance, 0) / team.length)
    : null;
  const empty = (
    <p className="py-8 text-center text-[13px] text-muted">
      Nobody yet. They add their team in the customer app.
    </p>
  );
  const best = [...team].sort((a, b) => b.rating - a.rating || b.done - a.done);

  return (
    <div className="grid gap-[23px] phone:gap-3.5">
      <section
        aria-label="Team figures"
        className="grid grid-cols-2 gap-[23px] @min-[680px]/content:grid-cols-4 phone:gap-3.5"
      >
        <StatCard
          shape="kpi"
          label="People"
          value={formatNumber(team.length)}
          footnote={`${formatNumber(clento)} from Clento`}
        />
        <StatCard
          shape="kpi"
          label="In today"
          value={formatNumber(inNow)}
          footnote={`of ${formatNumber(team.length)}`}
        />
        <StatCard
          shape="kpi"
          label="Attendance"
          value={attendance === null ? 'Not yet' : `${attendance}%`}
          footnote="Last 30 days"
        />
        <StatCard
          shape="kpi"
          label="Tasks done"
          value={formatNumber(team.reduce((sum, p) => sum + p.done, 0))}
          footnote="Last 30 days"
        />
      </section>
      <FormSection title="Attendance">
        <DataTable
          columns={ATTENDANCE}
          rows={team}
          rowSize="airy"
          getRowId={(p) => p.id}
          caption={`Attendance at ${customer.name}`}
          empty={empty}
        />
        {team.length > 0 && (
          <ul
            aria-label="Legend"
            className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-muted"
          >
            <li>Monday to today:</li>
            {(['present', 'absent', 'off'] as const).map((d) => (
              <li key={d} className="flex items-center gap-1.5">
                <span aria-hidden className={cn('size-3 rounded-[4px]', DOT[d])} />
                {WEEK_LABELS[d]}
              </li>
            ))}
          </ul>
        )}
      </FormSection>
      <TeamShifts live={live} />
      <FormSection title="Performance" description="The last 30 days, best rated first.">
        <DataTable
          columns={PERFORMANCE}
          rows={best}
          rowSize="airy"
          getRowId={(p) => p.id}
          caption={`Work of the team at ${customer.name}, last 30 days`}
          empty={empty}
        />
      </FormSection>
    </div>
  );
}
