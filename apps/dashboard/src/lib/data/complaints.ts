import 'server-only';
import { currentAdmin } from '@/mocks/admin';
import { bookings } from '@/mocks/bookings';
import { complaints } from '@/mocks/complaints';
import { customers } from '@/mocks/customers';
import { orders } from '@/mocks/orders';
import { staff } from '@/mocks/staff';
import type { Complaint, ComplaintData, ComplaintStatus } from '@/types/complaint';
import { COMPLAINT_STATUSES, PRIORITY_ORDER } from './complaintRules';
import { NOW_TIME, formatWhen } from './orders';
import { TODAY } from './today';

/*
 * Complaints and support (16). Every ticket names a real customer; a ticket about a job names
 * the real booking, and its staff are the people assigned to that booking. Tab counts and the
 * rail badge (Open) are counted from the same tickets.
 */

const customerById = new Map(customers.map((c) => [c.id, c]));
const bookingById = new Map(bookings.map((b) => [b.id, b]));
const orderIds = new Set(orders.map((o) => o.id));
const staffById = new Map(staff.map((s) => [s.id, s]));

/** Which day the Bookings page shows a booking under (it covers 3 to 5 Dec). */
const BOOKING_DAY: Record<string, string> = {
  '2026-12-03': 'yesterday',
  '2026-12-05': 'tomorrow',
};

const tickets: Complaint[] = complaints.map((t) => {
  const customer = customerById.get(t.customerId);
  if (!customer) throw new Error(`Ticket ${t.id}: unknown customer ${t.customerId}`);
  const booking = t.bookingId ? bookingById.get(t.bookingId) : undefined;
  if (t.bookingId && (!booking || booking.customerId !== t.customerId))
    throw new Error(`Ticket ${t.id}: booking ${t.bookingId} is not ${t.customerId}'s`);
  if (t.orderId !== undefined && !orderIds.has(t.orderId))
    throw new Error(`Ticket ${t.id}: unknown order ${t.orderId}`);
  const bookingRef = booking ? `#BK-${booking.id.replace('bkg-', '')}` : null;
  return {
    id: t.id,
    ref: `#${t.id}`,
    title: t.title,
    priority: t.priority,
    status: t.status,
    category: t.category,
    customerId: customer.id,
    customerName: customer.name,
    contact: t.contact,
    assignee: t.assignee,
    createdDate: t.createdDate,
    createdTime: t.createdTime,
    createdWhen: formatWhen(t.createdDate, t.createdTime),
    booking:
      booking && bookingRef
        ? {
            id: booking.id,
            ref: bookingRef,
            href: `/bookings?${new URLSearchParams({
              ...(BOOKING_DAY[booking.date] ? { day: BOOKING_DAY[booking.date] } : {}),
              view: 'list',
              q: bookingRef.slice(1),
            })}`,
          }
        : null,
    order:
      t.orderId !== undefined
        ? { id: t.orderId, ref: `#${t.orderId}`, href: `/orders/${t.orderId}` }
        : null,
    staff: (booking?.staffIds ?? []).map((id) => {
      const person = staffById.get(id);
      if (!person) throw new Error(`Ticket ${t.id}: unknown staff ${id}`);
      return person.name;
    }),
    messages: t.messages.map((m, i) => ({
      ...m,
      id: `${t.id}-${i}`,
      author:
        m.kind === 'customer'
          ? t.contact
          : m.kind === 'note'
            ? 'Internal note'
            : (t.assignee ?? currentAdmin.name),
      when: formatWhen(m.date, m.time),
    })),
  };
});

/** Newest first within a tab, most urgent first for open tickets. */
const sorted = [...tickets].sort(
  (a, b) =>
    (a.status === 'open' && b.status === 'open'
      ? PRIORITY_ORDER.indexOf(a.priority) - PRIORITY_ORDER.indexOf(b.priority)
      : 0) ||
    `${b.createdDate} ${b.createdTime}`.localeCompare(`${a.createdDate} ${a.createdTime}`),
);

export async function getComplaints(): Promise<ComplaintData> {
  return { tickets: sorted, me: currentAdmin.name, now: { date: TODAY, time: NOW_TIME } };
}

export async function getComplaintCounts(): Promise<Record<ComplaintStatus, number>> {
  return Object.fromEntries(
    COMPLAINT_STATUSES.map((s) => [s, tickets.filter((t) => t.status === s).length]),
  ) as Record<ComplaintStatus, number>;
}
