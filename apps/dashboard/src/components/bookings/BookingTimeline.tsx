import { Card } from '@/components/ui/Card';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { cn } from '@/lib/cn';
import { SERVICE_HOURS, plusHours } from '@/lib/data/assignRules';
import {
  BOOKING_SERVICES,
  BOOKING_SERVICE_LABELS,
  BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
} from '@/lib/data/bookingRules';
import { formatTime } from '@/lib/format';
import type { BookingRow, BookingStatus } from '@/types/booking';
import { BookingCard } from './BookingCard';

/** Bars darken with what they still need: new is ink, done is a quiet grey. */
const BAR: Record<BookingStatus, string> = {
  new: 'bg-ink text-white hover:bg-graphite-2',
  assigned: 'border border-lavender bg-white text-ink hover:bg-pale-soft',
  'in-progress': 'bg-lavender text-ink hover:bg-pale-strong',
  completed: 'bg-chip text-chip-ink hover:bg-mist-strong',
};

const LANE = 42;
const LABEL_W = 128;

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

interface Bar {
  row: BookingRow;
  from: number;
  to: number;
  lane: number;
  end: string;
}

/** Start and end of a job in minutes: what happened where it is known, else what was booked. */
function toBar(row: BookingRow): Bar {
  const start = row.startedAt ?? row.startTime;
  const end = row.doneAt ?? plusHours(start, SERVICE_HOURS[row.service]);
  const from = minutes(start);
  // Never narrower than half an hour, so a job that finished early can still be clicked.
  return { row, from, to: Math.max(minutes(end), from + 30), end, lane: 0 };
}

/** Puts each bar on the first line where it does not overlap another. Returns the line count. */
function pack(bars: Bar[]): number {
  const ends: number[] = [];
  for (const bar of bars.sort((a, b) => a.from - b.from || a.to - b.to)) {
    const free = ends.findIndex((end) => end <= bar.from);
    bar.lane = free === -1 ? ends.length : free;
    ends[bar.lane] = bar.to;
  }
  return ends.length;
}

const hourLabel = (hour: number) => formatTime(`${hour % 24}:00`).replace(':00', '');

/*
 * Calendar view: one day as a timeline. Hours run across, services down, and every booking is a
 * bar from its start to its end, so clashes and gaps in the day show at a glance. The line marks
 * the time now (today only).
 */
export function BookingTimeline({
  rows,
  now,
  onOpen,
}: {
  rows: BookingRow[];
  /** HH:MM while the day shown is today. */
  now: string | null;
  onOpen: (id: string) => void;
}) {
  const bars = rows.map(toBar);
  const firstHour = Math.min(7, ...bars.map((b) => Math.floor(b.from / 60)));
  const lastHour = Math.max(18, ...bars.map((b) => Math.ceil(b.to / 60)));
  const hours = Array.from({ length: lastHour - firstHour + 1 }, (_, i) => firstHour + i);
  const span = (lastHour - firstHour) * 60;
  const at = (m: number) => `${((m - firstHour * 60) / span) * 100}%`;
  const groups = BOOKING_SERVICES.map((service) => {
    const own = bars.filter((b) => b.row.service === service);
    return { service, bars: own, lanes: pack(own) };
  }).filter((g) => g.bars.length > 0);

  return (
    <>
      <Agenda rows={rows} now={now} onOpen={onOpen} />
      {/* Plain white, not the card gradient: the hour and service headings stay put over it. */}
      <Card fill="stretch" className="bg-white bg-none px-[29px] pt-[22px] pb-[18px] phone:hidden">
        <ul aria-label="Bar colours" className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-[12px]">
          {BOOKING_STATUSES.map((s) => (
            <li key={s} className="flex items-center gap-2">
              <span aria-hidden className={cn('h-3 w-5 rounded-full', BAR[s])} />
              {BOOKING_STATUS_LABELS[s]}
            </li>
          ))}
        </ul>
        <ScrollArea axis="both" aria-label="Timeline" className="-mr-[6px] min-h-0 flex-1">
          <div className="relative min-w-[1040px]">
            <div
              aria-hidden
              className="sticky top-0 z-20 flex h-8 border-b border-line bg-white text-[11px] text-muted tabular-nums"
            >
              <div className="sticky left-0 z-10 shrink-0 bg-white" style={{ width: LABEL_W }} />
              <div className="relative mr-6 ml-5 flex-1">
                {hours.map((h) => (
                  <span
                    key={h}
                    className="absolute top-1.5 -translate-x-1/2 whitespace-nowrap"
                    style={{ left: at(h * 60) }}
                  >
                    {hourLabel(h)}
                  </span>
                ))}
                {now && (
                  <span
                    className="absolute top-1 -translate-x-1/2 rounded-full bg-violet-ink px-2 leading-[22px] font-semibold whitespace-nowrap text-white"
                    style={{ left: at(minutes(now)) }}
                  >
                    {formatTime(now)}
                  </span>
                )}
              </div>
            </div>

            {groups.map((group) => (
              <section
                key={group.service}
                aria-label={BOOKING_SERVICE_LABELS[group.service]}
                className="flex border-b border-line-soft last:border-0"
              >
                <h2
                  className="sticky left-0 z-10 shrink-0 bg-white pt-4 pr-3 text-[12px] leading-4 font-semibold"
                  style={{ width: LABEL_W }}
                >
                  {BOOKING_SERVICE_LABELS[group.service]}
                  <span className="block font-normal text-muted">
                    {group.bars.length} {group.bars.length === 1 ? 'booking' : 'bookings'}
                  </span>
                </h2>
                <div
                  className="relative mr-6 ml-5 flex-1"
                  style={{ height: group.lanes * LANE + 12 }}
                >
                  {hours.map((h) => (
                    <span
                      key={h}
                      aria-hidden
                      className="absolute inset-y-0 w-px bg-line-soft"
                      style={{ left: at(h * 60) }}
                    />
                  ))}
                  {/* Behind the bars, so it never crosses a name. */}
                  {now && (
                    <span
                      aria-hidden
                      className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-violet-ink"
                      style={{ left: at(minutes(now)) }}
                    />
                  )}
                  <ul>
                    {group.bars.map((b) => (
                      <li key={b.row.id}>
                        <button
                          type="button"
                          aria-haspopup="dialog"
                          aria-label={`${b.row.customerName}, ${BOOKING_STATUS_LABELS[b.row.status]}, ${formatTime(b.row.startedAt ?? b.row.startTime)} to ${formatTime(b.end)}`}
                          title={b.row.customerName}
                          onClick={() => onOpen(b.row.id)}
                          className={cn(
                            'absolute h-9 cursor-pointer overflow-hidden rounded-[12px] px-2.5 text-left transition-colors focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-violet motion-reduce:transition-none',
                            BAR[b.row.status],
                          )}
                          style={{
                            left: `calc(${at(b.from)} + 1px)`,
                            width: `calc(${((b.to - b.from) / span) * 100}% - 3px)`,
                            top: b.lane * LANE + 9,
                          }}
                        >
                          <span className="block truncate text-[12px] leading-4 font-semibold">
                            {b.row.customerName}
                          </span>
                          <span className="block truncate text-[11px] leading-[14px] opacity-75">
                            {formatTime(b.row.startedAt ?? b.row.startTime)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            ))}
          </div>
        </ScrollArea>
      </Card>
    </>
  );
}

/** Phones: the day as a list in time order, since a timeline is far wider than the screen. */
function Agenda({
  rows,
  now,
  onOpen,
}: {
  rows: BookingRow[];
  now: string | null;
  onOpen: (id: string) => void;
}) {
  const start = (r: BookingRow) => r.startedAt ?? r.startTime;
  const byTime = [...Map.groupBy(rows, (r) => start(r).slice(0, 2))].sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return (
    <ol aria-label="Bookings by hour" className="hidden phone:block">
      {byTime.map(([hour, list]) => (
        <li key={hour} className="mb-4 last:mb-0">
          <h2 className="mb-2 flex items-center gap-2 text-[13px] font-semibold">
            {hourLabel(Number(hour))}
            {now?.startsWith(hour) && (
              <span className="rounded-full bg-violet-ink px-2 text-[11px] leading-[18px] text-white">
                Now
              </span>
            )}
            <span aria-hidden className="h-px flex-1 bg-line" />
          </h2>
          <ul className="grid gap-[9px]">
            {[...list]
              .sort((a, b) => start(a).localeCompare(start(b)))
              .map((row) => (
                <li key={row.id}>
                  <BookingCard row={row} onOpen={onOpen} />
                </li>
              ))}
          </ul>
        </li>
      ))}
    </ol>
  );
}
