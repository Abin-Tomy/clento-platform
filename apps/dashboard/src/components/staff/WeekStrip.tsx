import { cn } from '@/lib/cn';
import type { AttendanceDay } from '@/types/staff';
import { WEEK_LABELS, type WeekState } from './labels';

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

/** Attendance this week, a square a day (15). */
export function WeekStrip({ week: days }: { week: AttendanceDay[] }) {
  const week: WeekState[] = DAYS.map((_, i) => days[i] ?? 'future');
  return (
    <>
      <ol className="grid grid-cols-7 gap-[7px]">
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
    </>
  );
}
