/*
 * Complaint rules shared by the server data layer and the Complaints screen (which recomputes
 * them after a reply on this screen). Pure functions: no mock imports and no 'server-only'.
 *
 *   response target  first reply to the customer within the priority's SLA from creation:
 *                    urgent 2 h, high 4 h, normal 24 h. Internal notes do not count.
 */
import type {
  Complaint,
  ComplaintCategory,
  ComplaintMessageRecord,
  ComplaintPriority,
  ComplaintStatus,
  TicketChange,
} from '@/types/complaint';

export const COMPLAINT_STATUSES: readonly ComplaintStatus[] = ['open', 'in-progress', 'resolved'];
export const COMPLAINT_STATUS_LABELS: Record<ComplaintStatus, string> = {
  open: 'Open',
  'in-progress': 'In progress',
  resolved: 'Resolved',
};
export const PRIORITY_LABELS: Record<ComplaintPriority, string> = {
  urgent: 'Urgent',
  high: 'High',
  normal: 'Normal',
};
export const CATEGORY_LABELS: Record<ComplaintCategory, string> = {
  service: 'Service quality',
  punctuality: 'Punctuality',
  product: 'Product',
  billing: 'Billing',
  request: 'Request',
};
export const SLA_HOURS: Record<ComplaintPriority, number> = { urgent: 2, high: 4, normal: 24 };

/** Most urgent first. */
export const PRIORITY_ORDER: ComplaintPriority[] = ['urgent', 'high', 'normal'];

/** Most urgent first for open tickets, then newest first. */
export const byUrgencyThenNewest = (a: Complaint, b: Complaint) =>
  (a.status === 'open' && b.status === 'open'
    ? PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority)
    : 0) || `${b.createdDate} ${b.createdTime}`.localeCompare(`${a.createdDate} ${a.createdTime}`);

/** The stored tickets with this session's: new ones added, then replies, assignees and statuses. */
export function liveTickets(
  stored: Complaint[],
  created: Complaint[],
  changes: Record<string, TicketChange>,
): Complaint[] {
  return [...stored, ...created]
    .map((t) => {
      const c = changes[t.id];
      return c
        ? {
            ...t,
            status: c.status ?? t.status,
            assignee: c.assignee ?? t.assignee,
            messages: [...t.messages, ...c.added],
          }
        : t;
    })
    .sort(byUrgencyThenNewest);
}

/** Open tickets after this session, from the stored count: the rail badge. */
export function openTicketsAfter(
  base: number,
  created: Complaint[],
  changes: Record<string, TicketChange>,
): number {
  const moved = Object.values(changes).reduce(
    (sum, c) => sum + Number((c.status ?? c.from) === 'open') - Number(c.from === 'open'),
    0,
  );
  return base + created.filter((t) => t.status === 'open').length + moved;
}

/** The next ticket id after the ones in use: "CP-219". */
export function nextTicketId(ids: string[]): string {
  return `CP-${Math.max(0, ...ids.map((id) => Number(id.replace('CP-', '')) || 0)) + 1}`;
}

/** Longest reply, in characters (after trimming). */
export const REPLY_MAX = 1000;

/** Minutes from the epoch of the mock calendar: dates as text, no clock or time zone. */
export function minutesOf(date: string, time: string): number {
  const [y, m, d] = date.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 60000) + h * 60 + min;
}

/** "1 h 20 m", "40 m", "2 d 3 h". */
export function formatDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  const days = Math.floor(m / 1440);
  const hours = Math.floor((m % 1440) / 60);
  const mins = m % 60;
  if (days > 0) return hours ? `${days} d ${hours} h` : `${days} d`;
  if (hours > 0) return mins ? `${hours} h ${mins} m` : `${hours} h`;
  return `${mins} m`;
}

export interface ResponseTarget {
  /** met / missed once replied; otherwise pending (time left) or overdue. */
  state: 'met' | 'missed' | 'pending' | 'overdue';
  label: string;
}

/** The response target against the fixed clock `now`. */
export function responseTarget(
  ticket: { priority: ComplaintPriority; createdDate: string; createdTime: string },
  messages: readonly ComplaintMessageRecord[],
  now: { date: string; time: string },
): ResponseTarget {
  const due = minutesOf(ticket.createdDate, ticket.createdTime) + SLA_HOURS[ticket.priority] * 60;
  const reply = messages.find((m) => m.kind === 'reply');
  if (reply) {
    const at = minutesOf(reply.date, reply.time);
    return at <= due
      ? { state: 'met', label: 'Met' }
      : { state: 'missed', label: `Missed by ${formatDuration(at - due)}` };
  }
  const left = due - minutesOf(now.date, now.time);
  return left >= 0
    ? { state: 'pending', label: `${formatDuration(left)} left` }
    : { state: 'overdue', label: `Overdue by ${formatDuration(-left)}` };
}

/** Why a reply cannot be sent, or null. */
export function replyError(text: string): string | null {
  const trimmed = text.trim();
  if (trimmed === '') return 'Write a message before sending.';
  if (trimmed.length > REPLY_MAX)
    return `Keep it to ${REPLY_MAX} characters. This one is ${trimmed.length}.`;
  return null;
}
