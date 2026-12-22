import 'server-only';
import { currentAdmin } from '@/mocks/admin';
import { bookings } from '@/mocks/bookings';
import { complaints } from '@/mocks/complaints';
import { customers } from '@/mocks/customers';
import { orders } from '@/mocks/orders';
import { staff } from '@/mocks/staff';
import type { BookingDay } from '@/types/booking';
import type { Complaint, ComplaintData, ComplaintStatus, TicketSubject } from '@/types/complaint';
import { formatDate, formatINR } from '@/lib/format';
import { BOOKING_SERVICE_LABELS, bookingHref, bookingRef } from './bookingRules';
import { DAY_DATES } from './bookings';
import { COMPLAINT_STATUSES, byUrgencyThenNewest } from './complaintRules';
import { NOW_TIME, formatWhen, orderTotal } from './orders';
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
const dayOf = new Map(Object.entries(DAY_DATES).map(([day, date]) => [date, day as BookingDay]));

const staffNames = (ids: string[], what: string) =>
  ids.map((id) => {
    const person = staffById.get(id);
    if (!person) throw new Error(`${what}: unknown staff ${id}`);
    return person.name;
  });

const tickets: Complaint[] = complaints.map((t) => {
  const customer = customerById.get(t.customerId);
  if (!customer) throw new Error(`Ticket ${t.id}: unknown customer ${t.customerId}`);
  const booking = t.bookingId ? bookingById.get(t.bookingId) : undefined;
  if (t.bookingId && (!booking || booking.customerId !== t.customerId))
    throw new Error(`Ticket ${t.id}: booking ${t.bookingId} is not ${t.customerId}'s`);
  if (t.orderId !== undefined && !orderIds.has(t.orderId))
    throw new Error(`Ticket ${t.id}: unknown order ${t.orderId}`);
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
    booking: booking
      ? {
          id: booking.id,
          ref: bookingRef(booking.id),
          href: bookingHref(booking.id, dayOf.get(booking.date) ?? 'today'),
        }
      : null,
    order:
      t.orderId !== undefined
        ? { id: t.orderId, ref: `#${t.orderId}`, href: `/orders/${t.orderId}` }
        : null,
    staff: staffNames(booking?.staffIds ?? [], `Ticket ${t.id}`),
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

const sorted = [...tickets].sort(byUrgencyThenNewest);

export async function getComplaints(): Promise<ComplaintData> {
  return { tickets: sorted, me: currentAdmin.name, now: { date: TODAY, time: NOW_TIME } };
}

export async function getComplaintCounts(): Promise<Record<ComplaintStatus, number>> {
  return Object.fromEntries(
    COMPLAINT_STATUSES.map((s) => [s, tickets.filter((t) => t.status === s).length]),
  ) as Record<ComplaintStatus, number>;
}

/** Orders offered per customer on New ticket: their latest few. */
const ORDERS_PER_CUSTOMER = 5;

/**
 * What New ticket offers as the subject: bookings on the days the Bookings page covers, and each
 * customer's latest orders.
 */
export async function getTicketSubjects(): Promise<{
  bookings: TicketSubject[];
  orders: TicketSubject[];
}> {
  const taken = new Map<string, number>();
  return {
    bookings: bookings.flatMap((b) => {
      const day = dayOf.get(b.date);
      if (!day) return [];
      const ref = bookingRef(b.id);
      return [
        {
          id: b.id,
          customerId: b.customerId,
          ref,
          label: `${ref} · ${BOOKING_SERVICE_LABELS[b.service]}, ${formatDate(b.date, 'day')}`,
          href: bookingHref(b.id, day),
          staff: staffNames(b.staffIds, `Booking ${b.id}`),
        },
      ];
    }),
    orders: [...orders].reverse().flatMap((o) => {
      const n = taken.get(o.customerId) ?? 0;
      if (n >= ORDERS_PER_CUSTOMER) return [];
      taken.set(o.customerId, n + 1);
      return [
        {
          id: String(o.id),
          customerId: o.customerId,
          ref: `#${o.id}`,
          label: `#${o.id} · ${formatINR(orderTotal(o))}, ${formatDate(o.date, 'day')}`,
          href: `/orders/${o.id}`,
          staff: [],
        },
      ];
    }),
  };
}
