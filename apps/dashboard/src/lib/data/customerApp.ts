import 'server-only';
import {
  COMMON_TASKS,
  DAILY_PACE,
  INDUSTRY_TASKS,
  ROLE_SECTIONS,
  SENT_BACK_REASON,
  TEAM_NAMES,
  TEAM_ROLES,
  type TaskTemplate,
} from '@/mocks/customerApp';
import { customerProfiles } from '@/mocks/customerProfiles';
import { customers } from '@/mocks/customers';
import { products } from '@/mocks/products';
import { sites } from '@/mocks/sites';
import { staff } from '@/mocks/staff';
import { staffProfiles } from '@/mocks/staffProfiles';
import type { CustomerSite } from '@/types/customer';
import type {
  BusinessProfile,
  CleaningTask,
  CustomerOperations,
  MaterialLine,
  ReportDay,
  SuggestProduct,
  TeamPerson,
  TeamShift,
} from '@/types/customerApp';
import type { AttendanceDay, ShiftState } from '@/types/staff';
import { isLow } from './customerAppRules';
import { num } from './industryRules';
import { NOW_TIME, addMinutes } from './orders';
import { floorName, seed } from './propertyRules';
import { customerStaff, recordedShifts } from './staffProfiles';
import { shiftName } from './staffRules';
import { suggestProducts } from './suggestRules';
import { TODAY, shiftDays } from './today';

/*
 * What customers tell Clento and run in the customer app: their business details (stored, one
 * record each) and their tasks, team, materials and daily figures. The app is not built, so the
 * second part is put together here from task templates (src/mocks/customerApp.ts) and the
 * business details, always the same way: figures on one page agree with each other, and Clento's
 * own staff appear with their real record. Statuses are as of 14:10 on 4 Dec.
 */

const profileById = new Map(customerProfiles.map((p) => [p.customerId, p]));
const sitesOf = (customerId: string) => sites.filter((s) => s.customerId === customerId);

export function getProfile(customerId: string): BusinessProfile {
  const record = profileById.get(customerId);
  if (!record) throw new Error(`${customerId} has no business profile`);
  const { industry, contactName, contactRole, gstin, answers } = record;
  return { industry, contactName, contactRole, gstin, answers };
}

/** Products on sale, as the suggestions use them. */
export const suggestable: SuggestProduct[] = products
  .filter((p) => p.status === 'active')
  .map(({ id, name, unit, category, image, price }) => ({
    id,
    name,
    unit,
    category,
    image,
    price,
  }));

/** HH:MM moved by minutes, within the day. */
const clock = (time: string, minutes: number) => addMinutes(TODAY, time, minutes).time;

// ---- Team ----

const SHIFTS = [
  ['07:00', '15:00'],
  ['09:00', '17:00'],
  ['06:00', '14:00'],
  ['12:00', '20:00'],
] as const;

type Person = Omit<TeamPerson, 'done' | 'onTime' | 'redone'>;

function sampleWeek(id: string): AttendanceDay[] {
  return Array.from({ length: 5 }, (_, i): AttendanceDay => {
    const n = seed(`${id}-day-${i}`) % 14;
    return n === 0 ? 'absent' : n === 1 && i < 4 ? 'off' : 'present';
  });
}

/** This week from someone's recorded shifts, so their page and the customer's agree. */
const recordedWeek = (shifts: { date: string; state: ShiftState }[]): AttendanceDay[] =>
  Array.from({ length: 5 }, (_, i): AttendanceDay => {
    const shift = shifts.find((s) => s.date === shiftDays(TODAY, i - 4));
    return !shift ? 'off' : shift.state === 'missed' ? 'absent' : 'present';
  });

/** Clento's people at their sites, the workers they enrolled, then the rest of their own team. */
function people(customerId: string, own: CustomerSite[], profile: BusinessProfile): Person[] {
  const siteIds = new Set(own.map((s) => s.id));
  const arrival = (id: string, start: string, in_: boolean) =>
    in_ && start < NOW_TIME ? clock(start, (seed(`${id}-in`) % 14) - 6) : null;

  const clento = staff
    .filter((s) => s.siteId !== null && siteIds.has(s.siteId))
    .map((s): Person => {
      const shift = staffProfiles
        .find((p) => p.staffId === s.id)
        ?.shifts.find((x) => x.date === TODAY);
      const start = shift?.start ?? '09:00';
      return {
        id: s.id,
        name: s.name,
        role: s.role,
        employer: 'clento',
        shiftStart: start,
        shiftEnd: shift?.end ?? '17:00',
        checkedIn: arrival(s.id, start, s.status === 'on-duty'),
        week: s.week,
        attendance: s.attendance,
        rating: s.rating,
        href: `/staff/${s.id}`,
      };
    });

  const enrolled = customerStaff.filter((p) => p.customerId === customerId);
  const size = Math.max(num(profile.answers, 'ownCleaners'), enrolled.length);
  const first = seed(`${customerId}-names`) % TEAM_NAMES.length;
  const theirs = Array.from({ length: size }, (_, i): Person => {
    const known = enrolled[i];
    const id = known?.id ?? `${customerId}-p${i + 1}`;
    const recorded = staffProfiles.find((p) => p.staffId === id)?.shifts;
    const today = recorded?.find((s) => s.date === TODAY);
    const [usualStart, usualEnd] = SHIFTS[i % SHIFTS.length];
    const start = today?.start ?? usualStart;
    const end = today?.end ?? usualEnd;
    const week = recorded ? recordedWeek(recorded) : sampleWeek(id);
    return {
      id,
      name: known?.name ?? TEAM_NAMES[(first + i * 7) % TEAM_NAMES.length],
      role: known?.role ?? TEAM_ROLES[i % TEAM_ROLES.length],
      employer: 'customer',
      shiftStart: start,
      shiftEnd: end,
      checkedIn: arrival(id, start, week[4] === 'present'),
      week,
      attendance: 86 + (seed(`${id}-att`) % 14),
      rating: known?.rating ?? 3.8 + (seed(`${id}-rate`) % 11) / 10,
      href: known ? `/staff/${known.id}` : null,
    };
  });
  return [...clento, ...theirs];
}

// ---- Shifts ----

/** From 24 Nov, where the recorded shifts start, to tomorrow. */
const FIRST_SHIFT_DAY = -10;

/** A sample person's state on a day: this week as in their attendance, before that mostly in. */
function sampleState(p: Person, offset: number): ShiftState | null {
  if (offset === 1) return seed(`${p.id}-next`) % 4 === 0 ? null : 'upcoming';
  if (offset > -5) {
    const day = p.week[offset + 4];
    if (day !== 'present') return day === 'absent' ? 'missed' : null;
    if (offset < 0) return 'done';
    if (p.shiftStart > NOW_TIME) return 'upcoming';
    return p.shiftEnd > NOW_TIME ? 'in-progress' : 'done';
  }
  // 28 and 29 Nov: the weekend.
  if (offset > -7) return null;
  const n = seed(`${p.id}-before${offset}`) % 12;
  return n === 0 ? 'missed' : n < 4 ? null : 'done';
}

/** Shifts on people's own pages as they are, and samples for the rest of the customer's team. */
function buildShifts(
  customerId: string,
  joinedOn: string,
  own: CustomerSite[],
  team: Person[],
): TeamShift[] {
  const nameOf = new Map([...staff, ...customerStaff].map((p) => [p.id, p.name]));
  const recorded = recordedShifts(customerId).map(({ staffId, shift }): TeamShift => ({
    ...shift,
    personId: staffId,
    personName: nameOf.get(staffId) ?? 'Unknown',
    personHref: `/staff/${staffId}`,
  }));
  const samples = team
    .filter((p) => p.href === null)
    .flatMap((p, i) => {
      const sections = ROLE_SECTIONS[p.role];
      return Array.from({ length: 2 - FIRST_SHIFT_DAY }, (_, d) => d + FIRST_SHIFT_DAY).flatMap(
        (offset): TeamShift[] => {
          const date = shiftDays(TODAY, offset);
          const state = sampleState(p, offset);
          if (!state || date < joinedOn) return [];
          const { section, scene } = sections[(i + offset - FIRST_SHIFT_DAY) % sections.length];
          return [
            {
              id: `${p.id}-${date}`,
              date,
              start: p.shiftStart,
              end: p.shiftEnd,
              section,
              state,
              scene: state === 'done' ? scene : null,
              name: shiftName(p.shiftStart),
              place: own[i % own.length].label,
              assignedBy: 'the customer',
              byCustomer: true,
              personId: p.id,
              personName: p.name,
              personHref: null,
            },
          ];
        },
      );
    });
  return [...recorded, ...samples].sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      b.start.localeCompare(a.start) ||
      a.personName.localeCompare(b.personName),
  );
}

// ---- Tasks ----

/** Days from today a task falls on, by how often it repeats. */
function dayOffset(id: string, frequency: TaskTemplate['frequency']): number {
  if (frequency === 'daily') return 0;
  if (frequency === 'weekly') return (seed(`${id}-week`) % 4) - 1;
  if (frequency === 'monthly') return (seed(`${id}-month`) % 9) - 3;
  return seed(`${id}-once`) % 2;
}

function buildTasks(
  customerId: string,
  own: CustomerSite[],
  profile: BusinessProfile,
  team: Person[],
): CleaningTask[] {
  const floors = Math.max(num(profile.answers, 'floors'), 1);
  const templates = [...COMMON_TASKS, ...INDUSTRY_TASKS[profile.industry]];
  const present = team.filter((p) => p.checkedIn !== null);
  let sentBack = seed(`${customerId}-back`) % 3 === 0;

  return templates.map((t, i): CleaningTask => {
    const id = `T-${customerId.replace('cus-', '')}-${String(i + 1).padStart(2, '0')}`;
    const site = own[i % own.length];
    const floor =
      t.place === 'outside'
        ? 'Outside'
        : floorName(t.place === 'ground' || floors === 1 ? 0 : 1 + (seed(id) % (floors - 1)));
    const date = shiftDays(TODAY, dayOffset(id, t.frequency));
    const late = seed(`${id}-late`) % 6 === 0;
    const soon = clock(NOW_TIME, 110);

    const passed = date < TODAY || (date === TODAY && t.due < NOW_TIME);
    const progress =
      passed && !(late && date === TODAY)
        ? 'completed'
        : date === TODAY && t.due < soon
          ? 'in-progress'
          : 'pending';
    // Finished a little before it was due, now and then a little after, never in the future.
    const finished = clock(t.due, (seed(`${id}-done`) % 40) - 32);
    const doneAt =
      progress !== 'completed'
        ? null
        : date === TODAY && finished >= NOW_TIME
          ? clock(NOW_TIME, -5)
          : finished;
    // Work in hand goes to someone who is in, on a shift that covers it.
    const able = present.filter((p) => p.shiftStart <= t.due && t.due <= p.shiftEnd);
    const pool = able.length > 0 ? able : present.length > 0 ? present : team;
    const again = sentBack && progress === 'pending';
    if (again) sentBack = false;
    return {
      id,
      title: t.title,
      place: `${site.label}, ${floor === 'Outside' ? 'outside' : floor.toLowerCase()}`,
      frequency: t.frequency,
      date,
      due: t.due,
      progress,
      doneAt,
      assigneeId: pool.length > 0 ? pool[seed(`${id}-who`) % pool.length].id : null,
      scene: progress === 'completed' ? t.scene : null,
      review:
        progress === 'completed'
          ? date === TODAY && seed(`${id}-check`) % 2 === 0
            ? 'waiting'
            : 'approved'
          : null,
      sentBack: again ? SENT_BACK_REASON : null,
    };
  });
}

// ---- Daily figures, and each person's part in them ----

function buildDays(customerId: string, joinedOn: string, daily: number, size: number): ReportDay[] {
  const start = seed(`${customerId}-pace`) % DAILY_PACE.length;
  return Array.from({ length: 30 }, (_, i): ReportDay => {
    const date = shiftDays(TODAY, i - 30);
    const n = seed(`${customerId}-${date}`);
    const planned = daily + (n % 3);
    const done = Math.round((planned * DAILY_PACE[(start + i) % DAILY_PACE.length]) / 10);
    const rostered = Math.max(1, size - ((n >>> 4) % 2));
    return {
      date,
      planned,
      done,
      onTime: Math.max(0, done - ((n >>> 6) % 3)),
      rostered,
      present: Math.max(0, rostered - Number((n >>> 9) % 4 === 0)),
    };
  }).filter((d) => d.date >= joinedOn);
}

/** total split over people by weight; the shares add up to it. */
function split(total: number, weights: number[]): number[] {
  const all = weights.reduce((a, b) => a + b, 0);
  const shares = weights.map((w) => Math.floor((total * w) / all));
  let rest = total - shares.reduce((a, b) => a + b, 0);
  return shares.map((s) => (rest-- > 0 ? s + 1 : s));
}

function withFigures(team: Person[], days: ReportDay[]): TeamPerson[] {
  if (team.length === 0) return [];
  const done = days.reduce((sum, d) => sum + d.done, 0);
  const late = done - days.reduce((sum, d) => sum + d.onTime, 0);
  const doneBy = split(
    done,
    team.map((p) => 4 + (seed(`${p.id}-share`) % 4)),
  );
  const lateBy = split(
    late,
    team.map((p) => 1 + (seed(`${p.id}-slow`) % 5)),
  );
  return team.map((p, i) => ({
    ...p,
    done: doneBy[i],
    onTime: Math.max(0, doneBy[i] - lateBy[i]),
    redone: Math.min(doneBy[i], seed(`${p.id}-redo`) % 4),
  }));
}

// ---- Materials ----

const MATERIALS = 9;

function buildMaterials(customerId: string, profile: BusinessProfile): MaterialLine[] {
  const short = seed(`${customerId}-short`) % 4 === 0;
  return suggestProducts(profile, suggestable, {})
    .slice(0, MATERIALS)
    .map(({ product, quantity }, i) => {
      const n = seed(`${customerId}-${product.id}`);
      const used = Math.max(1, Math.round((quantity * (80 + (n % 30))) / 100));
      const inHand =
        short && i % 3 === 0
          ? Math.floor(used * 0.18)
          : Math.ceil(used * 0.35) + Math.round((used * ((n >>> 5) % 80)) / 100);
      return {
        productId: product.id,
        name: product.name,
        unit: product.unit,
        price: product.price,
        inHand,
        used,
      };
    });
}

const materials = new Map(
  customers.map((c) => [c.id, buildMaterials(c.id, getProfile(c.id))] as const),
);

/** How many materials are running low at a customer. */
export const lowMaterials = (customerId: string): number =>
  (materials.get(customerId) ?? []).filter(isLow).length;

export function getOperations(customerId: string): CustomerOperations {
  const customer = customers.find((c) => c.id === customerId);
  if (!customer) throw new Error(`Unknown customer ${customerId}`);
  const profile = getProfile(customerId);
  const own = sitesOf(customerId);
  const team = people(customerId, own, profile);
  const tasks = buildTasks(customerId, own, profile, team);
  const daily = tasks.filter((t) => t.frequency === 'daily').length;
  const days = buildDays(customerId, customer.joinedOn, daily, team.length);
  return {
    tasks,
    team: withFigures(team, days),
    shifts: buildShifts(customerId, customer.joinedOn, own, team),
    materials: materials.get(customerId) ?? [],
    days,
  };
}
