'use client';

import { useId, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CustomerPicker, useCustomerChoices } from '@/components/form/CustomerPicker';
import { FormPage } from '@/components/form/FormPage';
import { FormSection } from '@/components/form/FormSection';
import { focusFirstError } from '@/components/form/focusFirstError';
import { useSession } from '@/components/session/SessionProvider';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import {
  BOOKING_SERVICE_LABELS,
  bookingHref,
  bookingRef,
  type DayDates,
} from '@/lib/data/bookingRules';
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  PRIORITY_ORDER,
  SLA_HOURS,
  nextTicketId,
  replyError,
} from '@/lib/data/complaintRules';
import { formatDate, formatINR } from '@/lib/format';
import type { PageMeta } from '@/config/pages';
import type { BookingDay } from '@/types/booking';
import type {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  TicketSubject,
} from '@/types/complaint';
import type { CustomerChoice } from '@/types/customer';

type Errors = Partial<
  Record<'customer' | 'contact' | 'title' | 'category' | 'description', string>
>;

const CATEGORIES = Object.keys(CATEGORY_LABELS) as ComplaintCategory[];
const DAYS: BookingDay[] = ['yesterday', 'today', 'tomorrow'];
const NOTHING = 'none';

export interface TicketFormProps {
  meta: PageMeta;
  customers: CustomerChoice[];
  bookings: TicketSubject[];
  orders: TicketSubject[];
  dayDates: DayDates;
  /** Stored ticket ids, so the new one continues the sequence. */
  ids: string[];
  /** Who "me" is on a ticket. */
  me: string;
}

/** The stored subjects with the bookings and orders made in this session. */
function useSubjects({ bookings, orders, dayDates }: TicketFormProps) {
  const { changes } = useSession();
  return useMemo(() => {
    const crew = (id: string, stored: string[]) =>
      changes.assignments[id]?.map((p) => p.name) ?? stored;
    return {
      bookings: [
        ...changes.bookings.map((b): TicketSubject => {
          const ref = bookingRef(b.id);
          return {
            id: b.id,
            customerId: b.customerId,
            ref,
            label: `${ref} · ${BOOKING_SERVICE_LABELS[b.service]}, ${formatDate(b.date, 'day')}`,
            href: bookingHref(b.id, DAYS.find((d) => dayDates[d] === b.date) ?? 'today'),
            staff: crew(b.id, []),
          };
        }),
        ...bookings.map((b) => ({ ...b, staff: crew(b.id, b.staff) })),
      ],
      orders: [
        ...[...changes.orders].reverse().map((o) => ({
          id: String(o.id),
          customerId: o.customerId,
          ref: `#${o.id}`,
          label: `#${o.id} · ${formatINR(o.total)}, ${formatDate(o.date, 'day')}`,
          href: `/orders/${o.id}`,
          staff: [],
        })),
        ...orders,
      ],
    };
  }, [bookings, orders, dayDates, changes.bookings, changes.orders, changes.assignments]);
}

/**
 * New ticket: who raised it, what it is about and what they said. Saved for the session only
 * (SessionProvider): it opens on the Complaints board, first in Open, and counts in the rail
 * badge. ?booking= (a booking's details) fills in the booking and its customer,
 * ?customer= (a customer's page) the customer.
 */
export function TicketForm(props: TicketFormProps) {
  const { meta, customers: storedCustomers, ids, me } = props;
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const { baseline, changes, addTicket } = useSession();
  const customers = useCustomerChoices(storedCustomers);
  const subjects = useSubjects(props);
  const formId = useId();

  const preset = subjects.bookings.find((b) => b.id === params.get('booking'));
  const [customerId, setCustomerId] = useState(
    preset?.customerId ?? customers.find((c) => c.id === params.get('customer'))?.id ?? '',
  );
  const [subject, setSubject] = useState(preset ? `booking/${preset.id}` : NOTHING);
  const [contact, setContact] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ComplaintCategory | ''>('');
  const [priority, setPriority] = useState<ComplaintPriority>('normal');
  const [assignee, setAssignee] = useState('');
  const [description, setDescription] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const customer = customers.find((c) => c.id === customerId);
  const ownBookings = subjects.bookings.filter((b) => b.customerId === customerId);
  const ownOrders = subjects.orders.filter((o) => o.customerId === customerId);

  function changeCustomer(id: string) {
    setCustomerId(id);
    setSubject(NOTHING);
    // Customers added in this session have a contact person on record.
    const added = changes.customers.find((c) => c.id === id);
    if (!contact.trim() && added) setContact(added.contactName);
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!customerId) next.customer = 'Choose the customer.';
    if (!contact.trim()) next.contact = 'Enter who raised it.';
    if (!title.trim()) next.title = 'Give the ticket a short title.';
    if (!category) next.category = 'Choose a category.';
    if (!description.trim()) next.description = 'Write what they said.';
    else next.description = replyError(description) ?? undefined;
    if (!next.description) delete next.description;
    return next;
  }

  const errors: Errors = submitted ? validate() : {};

  function save() {
    setSubmitted(true);
    if (Object.keys(validate()).length > 0 || !customer || !category) {
      toast({
        title: 'Check the ticket',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      focusFirstError(formId);
      return;
    }
    const id = nextTicketId([...ids, ...changes.tickets.map((t) => t.id)]);
    const booking = ownBookings.find((b) => subject === `booking/${b.id}`);
    const order = ownOrders.find((o) => subject === `order/${o.id}`);
    const ticket: Complaint = {
      id,
      ref: `#${id}`,
      title: title.trim(),
      priority,
      status: 'open',
      category,
      customerId: customer.id,
      customerName: customer.name,
      contact: contact.trim(),
      assignee: assignee || null,
      createdDate: baseline.today,
      createdTime: baseline.now,
      createdWhen: baseline.packedAt,
      booking: booking ? { id: booking.id, ref: booking.ref, href: booking.href } : null,
      order: order ? { id: Number(order.id), ref: order.ref, href: order.href } : null,
      staff: booking?.staff ?? [],
      messages: [
        {
          id: `${id}-0`,
          kind: 'customer',
          date: baseline.today,
          time: baseline.now,
          text: description.trim(),
          author: contact.trim(),
          when: baseline.packedAt,
        },
      ],
    };
    addTicket(ticket);
    toast({
      title: `Ticket ${ticket.ref} created`,
      description: `Reply within ${SLA_HOURS[priority]} hours to meet the target.`,
    });
    router.push(`/complaints?c=${id}`);
  }

  return (
    <FormPage
      meta={meta}
      formId={formId}
      cancelHref="/complaints"
      submitLabel="Create ticket"
      onSubmit={save}
    >
      <div className="grid items-start gap-[23px] @min-[900px]:grid-cols-2 phone:gap-3.5">
        <FormSection title="Who and what">
          <div className="grid gap-3">
            <CustomerPicker
              customers={customers}
              value={customerId}
              onChange={changeCustomer}
              error={errors.customer}
            />
            <Field
              spacing="none"
              label="Raised by"
              hint="Name and role at the customer"
              error={errors.contact}
            >
              {(p) => (
                <Input
                  {...p}
                  tone="card"
                  autoComplete="off"
                  placeholder="e.g. Priya Nair, facility manager"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              )}
            </Field>
            <Field spacing="none" label="About">
              {(p) => (
                <Select
                  {...p}
                  tone="card"
                  disabled={!customer}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  options={[
                    {
                      value: NOTHING,
                      label: customer
                        ? ownBookings.length + ownOrders.length > 0
                          ? 'No booking or order'
                          : 'No recent bookings or orders'
                        : 'Choose the customer first',
                    },
                    ...ownBookings.map((b) => ({
                      value: `booking/${b.id}`,
                      label: `Booking ${b.label}`,
                    })),
                    ...ownOrders.map((o) => ({
                      value: `order/${o.id}`,
                      label: `Order ${o.label}`,
                    })),
                  ]}
                />
              )}
            </Field>
          </div>
        </FormSection>

        <FormSection title="The issue">
          <div className="grid gap-3">
            <Field spacing="none" label="Title" error={errors.title}>
              {(p) => (
                <Input
                  {...p}
                  tone="card"
                  autoComplete="off"
                  maxLength={80}
                  placeholder="e.g. Crew left before the washrooms were done"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              )}
            </Field>
            <div className="grid gap-3 @min-[560px]:grid-cols-2">
              <Field spacing="none" label="Category" error={errors.category}>
                {(p) => (
                  <Select
                    {...p}
                    tone="card"
                    value={category}
                    placeholder="Choose a category"
                    onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                    options={CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))}
                  />
                )}
              </Field>
              <Field
                spacing="none"
                label="Priority"
                hint={`Reply within ${SLA_HOURS[priority]} hours`}
              >
                {(p) => (
                  <Select
                    {...p}
                    tone="card"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as ComplaintPriority)}
                    options={PRIORITY_ORDER.map((x) => ({ value: x, label: PRIORITY_LABELS[x] }))}
                  />
                )}
              </Field>
            </div>
            <Field spacing="none" label="What they said" error={errors.description}>
              {(p) => (
                <Textarea
                  {...p}
                  tone="card"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              )}
            </Field>
            <Field spacing="none" label="Assigned to">
              {(p) => (
                <Select
                  {...p}
                  tone="card"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  options={[
                    { value: '', label: 'Unassigned' },
                    { value: me, label: `${me} (you)` },
                  ]}
                />
              )}
            </Field>
          </div>
        </FormSection>
      </div>
    </FormPage>
  );
}
