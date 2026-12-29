import { Avatar } from '@/components/ui/Avatar';
import { Card, CardBody } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { StatCard } from '@/components/ui/StatCard';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format';
import type { StaffDetail } from '@/types/staff';
import { DOCUMENT_LABELS, WEEK_LABELS, type WeekState } from './labels';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
/** present dark, absent outlined, off day muted, still to come light. */
const SQUARE: Record<WeekState, string> = {
  present: 'bg-bar',
  absent: 'border border-control-border bg-surface',
  off: 'bg-chip',
  before: 'border border-dashed border-control-border bg-transparent',
  future: 'bg-frost',
};

const LEGEND: WeekState[] = ['present', 'absent', 'off', 'before', 'future'];

/** The selected person (15, right panel). No salary row (no payroll). */
export function StaffPanel({ person: p }: { person: StaffDetail }) {
  const week: WeekState[] = DAYS.map((_, i) => p.week[i] ?? 'future');
  return (
    <Card
      fill
      as="aside"
      aria-labelledby="staff-panel-name"
      className="min-w-0 pt-[26px] pb-[26px] @min-[960px]:max-h-full @min-[960px]:self-start"
    >
      {/* Keyed by person: the next person's details fade in instead of swapping letter by letter. */}
      <CardBody key={p.id} className="pane-enter">
        <div className="flex items-center gap-3">
          <Avatar name={p.name} size={52} tone="ink" aria-hidden />
          <div className="min-w-0">
            <h2
              id="staff-panel-name"
              className="text-[26px] leading-[30px] font-bold tracking-[-0.03em] [overflow-wrap:anywhere]"
            >
              {p.name}
            </h2>
            <p className="text-[11px] text-muted">
              {p.role} · joined {p.joined} · ID {p.code}
            </p>
          </div>
        </div>

        <div className="mt-[14px] grid grid-cols-3 gap-[22px] phone:gap-2">
          <StatCard
            shape="pill"
            label="Attendance"
            value={p.attendance === null ? 'Not yet' : `${p.attendance}%`}
          />
          <StatCard shape="pill" label="Rating" value={p.rating?.toFixed(1) ?? 'Not yet'} />
          <StatCard shape="pill" label="Jobs, 30 days" value={formatNumber(p.jobs30)} />
        </div>

        <h3 className="mt-[11px] text-[13px] font-semibold">Attendance this week</h3>
        <ol className="mt-[3px] grid grid-cols-7 gap-[7px]">
          {DAYS.map((day, i) => (
            <li key={day} className="flex flex-col items-center gap-[5px]">
              <span aria-hidden className={cn('h-[34px] w-full rounded-[10px]', SQUARE[week[i]])} />
              <span className="text-[11px] leading-none text-muted">
                {day}
                <span className="sr-only">: {WEEK_LABELS[week[i]]}</span>
              </span>
            </li>
          ))}
        </ol>
        <ul
          className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted"
          aria-label="Legend"
        >
          {LEGEND.filter((state) => state !== 'before' || week.includes(state)).map((state) => (
            <li key={state} className="flex items-center gap-1.5">
              <span aria-hidden className={cn('size-2.5 rounded-[3px]', SQUARE[state])} />
              {WEEK_LABELS[state]}
            </li>
          ))}
        </ul>

        <h3 className="mt-[14px] text-[13px] font-semibold">Details</h3>
        <dl className="mt-1 text-[13px]">
          <div className="flex min-h-[43px] items-center gap-3 border-b border-line-soft px-2.5">
            <dt className="w-[84px] shrink-0 text-muted">Phone</dt>
            <dd className="tabular-nums">{p.phone}</dd>
          </div>
          <div className="flex min-h-[43px] items-center gap-3 border-b border-line-soft px-2.5 py-2">
            <dt className="w-[84px] shrink-0 text-muted">Skills</dt>
            <dd>{p.skills.join(', ')}</dd>
          </div>
          <div className="flex min-h-[47px] items-center gap-3 px-2.5 py-2">
            <dt className="w-[84px] shrink-0 text-muted">Documents</dt>
            <dd className="flex flex-wrap gap-1.5">
              {(['id', 'police'] as const).map((doc) =>
                p.documents.includes(doc) ? (
                  <Chip key={doc} dot variant="accent">
                    {DOCUMENT_LABELS[doc]}
                  </Chip>
                ) : (
                  <Chip key={doc} variant="neutral">
                    {DOCUMENT_LABELS[doc]} pending
                  </Chip>
                ),
              )}
            </dd>
          </div>
        </dl>
      </CardBody>
    </Card>
  );
}
