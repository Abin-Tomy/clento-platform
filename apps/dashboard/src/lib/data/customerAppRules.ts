/*
 * Rules for what a customer runs in their app, shared by the server and the browser: task status,
 * this session's changes, materials running low, and the reports. Pure functions: no mock imports
 * and no 'server-only'.
 */
import { daysBetween, shiftDays } from '@/lib/dates';
import { formatDate, formatNumber } from '@/lib/format';
import type {
  CleaningTask,
  CustomerAppChange,
  CustomerOperations,
  MaterialLine,
  ReportDay,
  ReportPeriod,
  TaskFrequency,
  TaskStatus,
  TaskTab,
  TeamPerson,
} from '@/types/customerApp';

export const NO_APP_CHANGE: CustomerAppChange = { tasks: {}, rooms: [] };

/** A customer added in this session: nothing has come from the app yet. */
export const NO_OPERATIONS: CustomerOperations = {
  tasks: [],
  team: [],
  shifts: [],
  materials: [],
  days: [],
};

// ---- Tasks ----

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pending: 'Pending',
  'in-progress': 'In progress',
  completed: 'Completed',
  overdue: 'Overdue',
};
export const TASK_TABS: readonly TaskTab[] = [
  'all',
  'pending',
  'in-progress',
  'overdue',
  'completed',
  'to-check',
];
export const TASK_TAB_LABELS: Record<TaskTab, string> = {
  all: 'All',
  ...TASK_STATUS_LABELS,
  'to-check': 'To check',
};
export const FREQUENCIES: readonly TaskFrequency[] = ['once', 'daily', 'weekly', 'monthly'];
export const FREQUENCY_LABELS: Record<TaskFrequency, string> = {
  once: 'Once',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
};

export interface Clock {
  today: string;
  /** HH:MM. */
  now: string;
}

/** Overdue: not completed, and its day or time has passed. */
export function taskStatus(t: CleaningTask, { today, now }: Clock): TaskStatus {
  if (t.progress === 'completed') return 'completed';
  return t.date < today || (t.date === today && t.due < now) ? 'overdue' : t.progress;
}

export const inTaskTab = (t: CleaningTask, tab: TaskTab, clock: Clock): boolean =>
  tab === 'all' || (tab === 'to-check' ? t.review === 'waiting' : taskStatus(t, clock) === tab);

/** Stored tasks with this session's: changed ones replaced, new ones added. In time order. */
export function liveTasks(
  stored: CleaningTask[],
  changed: Record<string, CleaningTask>,
): CleaningTask[] {
  const known = new Set(stored.map((t) => t.id));
  return [
    ...stored.map((t) => changed[t.id] ?? t),
    ...Object.values(changed).filter((t) => !known.has(t.id)),
  ].sort((a, b) => `${a.date} ${a.due}`.localeCompare(`${b.date} ${b.due}`));
}

/** The next task id of a customer: "T-002-13". */
export function nextTaskId(customerId: string, tasks: CleaningTask[]): string {
  const max = Math.max(0, ...tasks.map((t) => Number(t.id.split('-')[2]) || 0));
  return `T-${customerId.replace('cus-', '')}-${String(max + 1).padStart(2, '0')}`;
}

// ---- Materials ----

/** Fewer days than this left counts as low. */
export const LOW_DAYS = 7;

/** Days it lasts at the rate it was used in the last 30 days. */
export const daysLeft = (m: Pick<MaterialLine, 'inHand' | 'used'>): number =>
  m.used === 0 ? Infinity : Math.floor((m.inHand * 30) / m.used);

export const isLow = (m: Pick<MaterialLine, 'inHand' | 'used'>) => daysLeft(m) < LOW_DAYS;

/** Units to order so it lasts 30 days again. */
export const topUp = (m: MaterialLine) => Math.max(1, m.used - m.inHand);

export const restockMessage = (contact: string, lines: MaterialLine[]) =>
  [
    `Hello ${contact.split(' ')[0]}, this is Clento.`,
    '',
    'These materials are running low at your site:',
    ...lines.map((m) => `- ${m.name}: ${formatNumber(m.inHand)} left`),
    '',
    'Would you like us to send more?',
  ].join('\n');

// ---- Reports ----

export const REPORT_PERIODS: readonly ReportPeriod[] = ['daily', 'weekly', 'monthly'];
export const REPORT_PERIOD_LABELS: Record<ReportPeriod, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
};
const DAYS_IN: Record<ReportPeriod, number> = { daily: 1, weekly: 7, monthly: 30 };

/** Today so far: from the live tasks and who came in. */
export function reportToday(tasks: CleaningTask[], team: TeamPerson[], today: string): ReportDay {
  const own = tasks.filter((t) => t.date === today);
  const done = own.filter((t) => t.progress === 'completed');
  return {
    date: today,
    planned: own.length,
    done: done.length,
    onTime: done.filter((t) => t.doneAt !== null && t.doneAt <= t.due).length,
    present: team.filter((p) => p.week.at(-1) === 'present').length,
    rostered: team.filter((p) => p.week.at(-1) === 'present' || p.week.at(-1) === 'absent').length,
  };
}

export interface ReportBar {
  key: string;
  label: string;
  title: string;
  done: number;
  planned: number;
}

export interface Report {
  from: string;
  to: string;
  planned: number;
  done: number;
  onTime: number;
  /** Percent; null when nobody was due to work. */
  attendance: number | null;
  /** A bar a day, or a bar a week for the month. */
  bars: ReportBar[];
}

/** The report of a period ending today. days: the days before today, oldest first. */
export function buildReport(days: ReportDay[], today: ReportDay, period: ReportPeriod): Report {
  const from = shiftDays(today.date, 1 - DAYS_IN[period]);
  const own = [...days.filter((d) => d.date >= from), today];
  const sum = (key: 'planned' | 'done' | 'onTime' | 'present' | 'rostered') =>
    own.reduce((total, d) => total + d[key], 0);
  const rostered = sum('rostered');

  const groups = new Map<number, ReportDay[]>();
  for (const d of own) {
    const back = daysBetween(d.date, today.date);
    const group = period === 'monthly' ? Math.floor(back / 7) : back;
    groups.set(group, [...(groups.get(group) ?? []), d]);
  }
  const bars = [...groups.values()].map((group): ReportBar => {
    const first = group[0].date;
    const last = group[group.length - 1].date;
    const single = first === last;
    return {
      key: first,
      label: formatDate(first, 'day'),
      title: single
        ? formatDate(first, 'day')
        : `${formatDate(first, 'day')} to ${formatDate(last, 'day')}`,
      done: group.reduce((total, d) => total + d.done, 0),
      planned: group.reduce((total, d) => total + d.planned, 0),
    };
  });

  return {
    from: own[0].date,
    to: today.date,
    planned: sum('planned'),
    done: sum('done'),
    onTime: sum('onTime'),
    attendance: rostered === 0 ? null : Math.round((sum('present') / rostered) * 100),
    bars,
  };
}

/** part of whole in percent, null when there is no whole. */
export const percent = (part: number, whole: number): number | null =>
  whole === 0 ? null : Math.round((part / whole) * 100);

/** Rows as a CSV file's text. A cell never starts a formula in a spreadsheet. */
export const toCsv = (rows: (string | number)[][]): string =>
  rows
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell);
          const safe = typeof cell === 'string' && /^[=+\-@]/.test(text) ? `'${text}` : text;
          return /[",\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
        })
        .join(','),
    )
    .join('\r\n');
