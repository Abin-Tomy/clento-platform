'use client';

import { useMemo, useRef, useState } from 'react';
import { Clock, MagicWand, Star } from '@phosphor-icons/react/ssr';
import { useSession } from '@/components/session/SessionProvider';
import { PhoneBar } from '@/components/layout/PhoneBar';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardDark } from '@/components/ui/Card';
import { ScrollArea } from '@/components/ui/ScrollArea';
import { Chip } from '@/components/ui/Chip';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { SearchInput } from '@/components/ui/SearchInput';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { planAssignments, withSessionBookings, withSessionStaff } from '@/lib/data/assignRules';
import { formatNumber, formatTime } from '@/lib/format';
import { scrollBehavior } from '@/lib/motion';
import { FOCUS_RING } from '@/lib/ui';
import { setUrlParams } from '@/lib/url';
import { isPhone } from '@/lib/use-phone';
import type {
  AssignPlan,
  AssignStaffData,
  NeedsStaffBooking,
  StaffCandidate,
} from '@/types/assign';
import { AutoAssignDialog } from './AutoAssignDialog';
import { StaffMap } from './StaffMap';

const NOTIFY_MS = 200;
/** Nearest people shown before "Show all" (06 shows six rows). */
const FIRST_ROWS = 6;

/** "Ravi Kumar", "Ravi Kumar and Nagma Reddy", "A, B and C". */
function joinNames(names: string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

/** The job's address in Google Maps. */
const mapsUrl = (address: string) =>
  `https://www.google.com/maps/search/?${new URLSearchParams({
    api: '1',
    query: address.includes('Hyderabad') ? address : `${address}, Hyderabad`,
  })}`;

function statusChip(c: StaffCandidate) {
  if (c.status === 'on-leave')
    return (
      <Chip dot variant="dark">
        On leave
      </Chip>
    );
  if (c.status === 'busy')
    return (
      <Chip dot variant="neutral">
        Busy until {formatTime(c.busyUntil ?? '')}
      </Chip>
    );
  return (
    <Chip dot variant="accent">
      Free
    </Chip>
  );
}

/**
 * Assign staff (06). Pick a booking on the left, tick people in the middle, then Assign and
 * notify. Or let the rules choose (planAssignments): Pick for me ticks the best people for this
 * booking, and Auto-assign all proposes a team for every booking left, to check before it goes out.
 * Assignments are kept for the session (SessionProvider), so the booking moves to
 * Assigned on the Bookings page and leaves Overview's count. The selected booking is mirrored in ?b= (replaceState: picking a booking is not a back step).
 */
export function AssignStaffBoard({
  data: stored,
  initialId,
}: {
  data: AssignStaffData;
  initialId: string | null;
}) {
  const { toast } = useToast();
  // Today's bookings made in this session need staff too, and people added in it can be sent.
  const { baseline, changes, assignStaff } = useSession();
  const assigned = changes.assignments;
  const data = useMemo(
    () =>
      withSessionBookings(
        withSessionStaff(stored, changes.staff, stored.hubArea),
        changes.bookings,
        baseline.today,
      ),
    [stored, changes.staff, changes.bookings, baseline.today],
  );
  const first = (data.bookings.find((b) => !assigned[b.id]) ?? data.bookings[0])?.id ?? null;
  const [selectedId, setSelectedId] = useState<string | null>(
    data.bookings.some((b) => b.id === initialId) ? initialId : first,
  );
  const [picks, setPicks] = useState<Record<string, string[]>>({});
  const [query, setQuery] = useState('');
  const [sending, setSending] = useState(false);
  const [showAll, setShowAll] = useState(false);
  /** What Auto-assign all proposed; kept while its dialog fades out. */
  const [plan, setPlan] = useState<AssignPlan[]>([]);
  const [planOpen, setPlanOpen] = useState(false);
  const staffRef = useRef<HTMLDivElement>(null);

  const booking = data.bookings.find((b) => b.id === selectedId) ?? null;
  const remaining = data.bookings.filter((b) => !assigned[b.id]).length;

  function select(id: string) {
    setSelectedId(id);
    setQuery('');
    setShowAll(false);
    setUrlParams({ b: id });
    // Phones: the staff to pick from are below the bookings, out of sight.
    if (isPhone()) staffRef.current?.scrollIntoView({ block: 'start', behavior: scrollBehavior() });
  }

  if (!booking) {
    return (
      <Card className="mt-[3px]">
        <p className="text-[13px] text-muted">Every booking today has staff.</p>
      </Card>
    );
  }

  // People assigned in this session are on that job until it ends.
  const busyHere = new Map<string, string>();
  for (const [id, people] of Object.entries(assigned)) {
    const b = data.bookings.find((x) => x.id === id);
    if (b) for (const p of people) busyHere.set(p.id, b.end);
  }
  const candidates = (data.candidates[booking.id] ?? []).map((c) =>
    busyHere.has(c.id) && c.status !== 'on-leave'
      ? { ...c, status: 'busy' as const, busyUntil: busyHere.get(c.id) ?? c.busyUntil }
      : c,
  );
  const needle = query.trim().toLowerCase();
  const matching = needle
    ? candidates.filter((c) => `${c.name} ${c.role}`.toLowerCase().includes(needle))
    : candidates;

  const done = assigned[booking.id];
  const picked = done?.map((p) => p.id) ?? picks[booking.id] ?? [];
  const pickedPeople = picked
    .map((id) => candidates.find((c) => c.id === id))
    .filter((c): c is StaffCandidate => c !== undefined);
  const need = booking.staffNeeded;
  // The nearest few, plus anyone already ticked further down; a search shows every match.
  const shown =
    needle || showAll
      ? matching
      : matching.filter((c, i) => i < FIRST_ROWS || picked.includes(c.id));
  const hidden = matching.length - shown.length;
  const full = picked.length >= need;

  function onSelectionChange(ids: string[]) {
    if (!booking || done) return;
    const allowed = ids.filter((id) => candidates.find((c) => c.id === id)?.status !== 'on-leave');
    setPicks((p) => ({ ...p, [booking.id]: allowed.slice(0, need) }));
  }

  function assignAndNotify() {
    if (!booking || picked.length === 0 || done) return;
    setSending(true);
    const people = pickedPeople.map(({ id, name }) => ({ id, name }));
    const names = people.map((p) => p.name);
    const current = booking;
    setTimeout(() => {
      assignStaff(current.id, people);
      setSending(false);
      toast({
        title: 'Staff notified',
        description: `${joinNames(names)} got ${current.ref} at ${current.customerName}.`,
      });
      // Next booking still needing staff, after this one in the list.
      const at = data.bookings.findIndex((b) => b.id === current.id);
      const next = [...data.bookings.slice(at + 1), ...data.bookings.slice(0, at)].find(
        (b) => !assigned[b.id] && b.id !== current.id,
      );
      if (next) select(next.id);
    }, NOTIFY_MS);
  }

  /** Ticks the best people for this booking; they can still be changed by hand. */
  function pickForMe() {
    if (!booking || done) return;
    const best = planAssignments(data, onlyOpen(booking.id))[0];
    if (!best || best.missing > 0) {
      toast({
        title: 'Not enough free staff',
        description: `${booking.customerName} needs ${need}. Pick someone who is busy, or change the time.`,
        variant: 'error',
      });
      return;
    }
    setQuery('');
    setPicks((p) => ({ ...p, [booking.id]: best.people.map((c) => c.id) }));
  }

  /** The assignments so far with every other open booking marked as taken by nobody. */
  function onlyOpen(id: string): Record<string, { id: string }[]> {
    return Object.fromEntries(
      data.bookings.filter((b) => b.id !== id).map((b) => [b.id, assigned[b.id] ?? []]),
    );
  }

  function assignPlan() {
    const ready = plan.filter((p) => p.people.length > 0);
    for (const { booking: b, people } of ready)
      assignStaff(
        b.id,
        people.map(({ id, name }) => ({ id, name })),
      );
    setPlanOpen(false);
    toast({
      title: 'Staff notified',
      description: `${formatNumber(ready.length)} ${ready.length === 1 ? 'booking has' : 'bookings have'} staff now.`,
    });
    const left = plan.find((p) => p.missing > 0);
    if (left) select(left.booking.id);
  }

  const columns: DataTableColumn<StaffCandidate>[] = [
    {
      key: 'name',
      header: 'Staff',
      render: (c) => (
        <span className="flex items-center gap-2.5">
          <Avatar
            name={c.name}
            size={32}
            tone={c.status === 'free' ? 'ink' : c.status === 'busy' ? 'navy' : 'mist'}
            aria-hidden
          />
          <span className="min-w-0">
            <span className="block font-semibold text-ink">{c.name}</span>
            <span className="block text-[11px] text-muted">{c.role}</span>
          </span>
        </span>
      ),
    },
    {
      key: 'distance',
      phone: 'plain',
      header: 'Distance',
      render: (c) => (
        <span className="tabular-nums" title={`From ${c.fromArea}`}>
          {c.distanceKm.toFixed(1)} km
        </span>
      ),
    },
    {
      key: 'rating',
      phone: 'plain',
      header: 'Rating',
      render: (c) =>
        c.rating === null ? (
          <span className="text-muted">Not yet</span>
        ) : (
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Star size={13} weight="fill" aria-hidden className="text-status-amber" />
            {c.rating.toFixed(1)}
          </span>
        ),
    },
    { key: 'status', phone: 'end', header: 'Status', render: statusChip },
  ];

  return (
    <div className="@container mt-[3px] flex min-h-0 flex-1 flex-col">
      <div className="grid min-h-0 flex-[0_1_auto] grid-cols-[minmax(0,1fr)] gap-6 @max-[1100px]:shrink-0 @max-[1100px]:pb-[18px] @min-[700px]:@max-[1100px]:grid-cols-[minmax(0,1fr)_280px] @min-[700px]:@max-[1100px]:items-start @min-[1100px]:grid-cols-[minmax(0,288fr)_minmax(0,674fr)_minmax(0,288fr)] @min-[1100px]:grid-rows-[minmax(0,1fr)] phone:gap-3.5">
        {/* Needs staff */}
        <Card
          fill
          as="section"
          aria-labelledby="needs-staff-title"
          className="min-w-0 pb-[36px] @min-[700px]:@max-[1100px]:col-span-2 @min-[700px]:@max-[1100px]:pb-[26px]"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="needs-staff-title" className="text-[15px] leading-tight font-bold">
              Needs staff
            </h2>
            <Chip dot variant="dark" aria-live="polite">
              {formatNumber(remaining)} {remaining === 1 ? 'booking' : 'bookings'}
            </Chip>
          </div>
          <Button
            size="sm"
            variant="secondary"
            icon={MagicWand}
            className="mt-3 w-full @min-[700px]:@max-[1100px]:w-auto @min-[700px]:@max-[1100px]:self-start"
            disabled={remaining === 0}
            onClick={() => {
              setPlan(planAssignments(data, assigned));
              setPlanOpen(true);
            }}
          >
            Auto-assign all
          </Button>
          {/* pt and pl keep the cards' focus rings inside the scroll area. */}
          <CardBody className="mt-[11px] -ml-1 pt-1 pl-1">
            <ul
              className="grid gap-[11px] pb-1 @min-[700px]:@max-[1100px]:grid-cols-3"
              aria-label="Bookings that need staff"
            >
              {data.bookings.map((b) => (
                <li key={b.id}>
                  <BookingCard
                    booking={b}
                    selected={b.id === booking.id}
                    assignedNames={(assigned[b.id] ?? []).map((p) => p.name)}
                    onSelect={() => select(b.id)}
                  />
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>

        {/* Available staff */}
        <div ref={staffRef} className="contents phone:block">
          <Card fill as="section" aria-labelledby="available-title" className="min-w-0 pb-[30px]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id="available-title" className="text-[15px] leading-tight font-bold">
                  Available staff near {booking.area}
                </h2>
                <p className="mt-[3px] text-[11px] text-muted">
                  Sorted by distance, skills and rating
                </p>
              </div>
              <div className="flex items-center gap-2.5 phone:w-full">
                <Button
                  size="sm"
                  variant="secondary"
                  icon={MagicWand}
                  disabled={Boolean(done)}
                  onClick={pickForMe}
                >
                  Pick for me
                </Button>
                <div className="w-[156px] phone:w-auto phone:min-w-0 phone:flex-1">
                  <SearchInput
                    tone="card"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Find staff"
                    aria-label="Find staff"
                  />
                </div>
              </div>
            </div>
            <DataTable
              fill
              className="mt-[14px]"
              columns={columns}
              rows={shown}
              getRowId={(c) => c.id}
              getRowLabel={(c) => c.name}
              caption={`Staff for ${booking.ref} at ${booking.customerName}, nearest first. Tick up to ${need}.`}
              selectable
              selectByRow
              selectAll="outside"
              selectedIds={picked}
              onSelectionChange={onSelectionChange}
              isRowDisabled={(c) =>
                c.status === 'on-leave' || Boolean(done) || (full && !picked.includes(c.id))
              }
              rowSize="airy"
              minWidth="min-w-[440px]"
              empty={needle ? `No staff match "${query.trim()}".` : 'No staff to show.'}
            />
            {hidden > 0 && (
              <Button variant="ghost" size="sm" className="mt-2.5" onClick={() => setShowAll(true)}>
                Show all {formatNumber(matching.length)} staff
              </Button>
            )}
          </Card>
        </div>

        {/* Location and selection */}
        <ScrollArea
          fade="both"
          aria-label="Location and selection"
          className="-mr-2 min-w-0 pr-0.5 @min-[1100px]:max-h-full @min-[1100px]:self-start"
        >
          <div className="grid min-w-0 gap-6 phone:gap-3.5">
            <Card
              as="section"
              aria-labelledby="location-title"
              className="min-w-0 pr-[6px] phone:pr-4!"
            >
              <div className="flex items-center justify-between gap-3 pr-[22px] phone:pr-0">
                <h2 id="location-title" className="text-[15px] leading-tight font-bold">
                  Location
                </h2>
                <a
                  href={mapsUrl(booking.address)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'touch-area rounded-sm text-xs font-semibold text-link underline underline-offset-[3px] hover:text-ink',
                    FOCUS_RING,
                  )}
                >
                  Open map
                  <span className="sr-only">
                    {' '}
                    of {booking.customerName} in Google Maps, new tab
                  </span>
                </a>
              </div>
              <StaffMap
                className="mt-[17px]"
                job={booking}
                people={shown.filter((c) => c.status !== 'on-leave')}
                selectedIds={picked}
                label={`Map: ${booking.customerName} in ${booking.area}${
                  pickedPeople.length
                    ? `, with ${joinNames(pickedPeople.map((p) => `${p.name} (${p.distanceKm.toFixed(1)} km)`))}`
                    : ''
                }`}
              />
              <p className="mt-[15px] text-[13px] font-bold">{booking.customerName}</p>
              <p className="mt-px pr-[22px] text-[11px] leading-[13px] text-muted">
                {booking.address}
              </p>
            </Card>

            {/* Phones: the bar at the bottom of the screen has the count and the button. */}
            <CardDark
              as="section"
              aria-labelledby="selected-title"
              className="min-w-0 phone:hidden"
            >
              <p className="text-[11px] text-white/60">{done ? 'Assigned' : 'Selected'}</p>
              <h2
                id="selected-title"
                className="mt-[5px] text-[28px] leading-none font-bold tracking-[-0.04em]"
              >
                {formatNumber(picked.length)} of {formatNumber(need)} staff
              </h2>
              <p className="mt-[15px] text-[11px] leading-[17px] text-white/80">
                {pickedPeople.length > 0
                  ? `${joinNames(pickedPeople.map((p) => `${p.name} (${p.role.toLowerCase()})`))}. `
                  : 'Nobody selected yet. '}
                {done
                  ? 'Notified. The job is in their app.'
                  : 'Staff get a push notification and the job in their app.'}
              </p>
              <p className="mt-2 min-h-[17px] text-[11px] text-sky" aria-live="polite">
                {!done && picked.length > 0 && picked.length < need
                  ? `Needs ${need}, ${picked.length} selected`
                  : ''}
              </p>
              <Button
                variant="ghost"
                // Disabled on the dark card: a translucent white pill with readable text,
                // instead of the default 40% opacity, which turned the label grey on grey.
                className="mt-2 w-full bg-white text-black! hover:bg-sky-soft! disabled:bg-white/15! disabled:text-white/70! disabled:opacity-100"
                disabled={picked.length === 0 || Boolean(done)}
                loading={sending}
                onClick={assignAndNotify}
              >
                {done ? 'Assigned' : 'Assign and notify'}
              </Button>
            </CardDark>
          </div>
        </ScrollArea>
      </div>
      <AutoAssignDialog
        open={planOpen}
        plan={plan}
        onClose={() => setPlanOpen(false)}
        onConfirm={assignPlan}
      />
      <PhoneBar label="Selected staff">
        <p className="min-w-0 flex-1 text-[13px] leading-[18px]" aria-live="polite">
          <span className="block font-bold">
            {formatNumber(picked.length)} of {formatNumber(need)} staff
          </span>
          <span className="block truncate text-[12px] text-muted phone:whitespace-normal">
            {booking.customerName}
          </span>
        </p>
        <Button
          disabled={picked.length === 0 || Boolean(done)}
          loading={sending}
          onClick={assignAndNotify}
        >
          {done ? 'Assigned' : 'Assign and notify'}
        </Button>
      </PhoneBar>
    </div>
  );
}

function BookingCard({
  booking: b,
  selected,
  assignedNames,
  onSelect,
}: {
  booking: NeedsStaffBooking;
  selected: boolean;
  assignedNames: string[];
  onSelect: () => void;
}) {
  const isAssigned = assignedNames.length > 0;
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn(
        'block w-full rounded-[22px] border-2 bg-surface px-3 pt-[10px] pb-[11px] text-left transition-colors motion-reduce:transition-none',
        selected ? 'border-ink' : 'border-transparent hover:border-line',
        FOCUS_RING,
      )}
    >
      <span className="flex items-start justify-between gap-2">
        <span className="min-w-0 text-[13px] leading-4 font-bold">{b.customerName}</span>
        {isAssigned ? (
          <Chip dot variant="accent">
            Assigned
          </Chip>
        ) : (
          b.urgent && (
            <Chip dot variant="dark">
              Urgent
            </Chip>
          )
        )}
      </span>
      <span className="mt-1 block text-[11px] text-muted">
        {b.serviceLabel} · {b.area}
        <span className="sr-only"> · Booking {b.ref}</span>
      </span>
      <span className="mt-[9px] flex items-end justify-between gap-2 text-[11px]">
        <span className="flex min-w-0 items-start gap-1.5">
          <Clock size={12} weight="duotone" aria-hidden className="mt-px shrink-0" />
          {b.window}
        </span>
        {!isAssigned && (
          <span className="shrink-0 text-right">
            Needs <span className="font-bold">{b.staffNeeded}</span> staff
          </span>
        )}
      </span>
      {isAssigned && (
        <span className="mt-1.5 block text-[11px] leading-[15px] font-semibold">
          {joinNames(assignedNames)}
        </span>
      )}
    </button>
  );
}
