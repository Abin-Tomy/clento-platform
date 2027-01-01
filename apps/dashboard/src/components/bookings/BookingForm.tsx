'use client';

import { useId, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CustomerPicker, useCustomerChoices } from '@/components/form/CustomerPicker';
import { FormSection } from '@/components/form/FormSection';
import { focusFirstError } from '@/components/form/focusFirstError';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { useSession } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import {
  BOOKING_SERVICES,
  BOOKING_SERVICE_LABELS,
  BOOKING_STATUSES,
  BOOKING_STATUS_LABELS,
  BOOKING_URGENCY_LABELS,
  SERVICE_PRICES,
  SERVICE_SLOTS,
  bookingRef,
  nextBookingId,
  type DayDates,
} from '@/lib/data/bookingRules';
import { formatINR, formatNumber, formatTime } from '@/lib/format';
import { parseEnum } from '@/lib/list';
import type { PageMeta } from '@/config/pages';
import type { BookingUrgency, NewBooking, ServiceId } from '@/types/booking';
import type { CustomerChoice } from '@/types/customer';

type FieldName = 'customer' | 'site' | 'service' | 'date' | 'slot' | 'urgency';
type Errors = Partial<Record<FieldName, string>>;

const URGENCIES: BookingUrgency[] = ['scheduled', 'instant', 'urgent'];
const URGENCY_HINTS: Record<BookingUrgency, string> = {
  scheduled: 'Booked for the date and time chosen.',
  instant: 'Today, as soon as a crew is free. Shows as urgent.',
  urgent: 'Flagged urgent: first in New and on Assign staff.',
};
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "7:00 am to 2:00 pm": the window a service's slots cover. */
const slotWindow = (service: ServiceId) => {
  const slots = SERVICE_SLOTS[service];
  return `${formatTime(slots[0])} to ${formatTime(slots[slots.length - 1])}`;
};

/**
 * New booking: customer and site, service, date and start time, urgency and notes. Saved for
 * the session only (SessionProvider): the booking joins New on the Bookings board and list for
 * its day, the header and Overview counts, and Assign staff when it is for today. ?status=
 * (a board column's + button) presets the column: only New can take a new booking, since a
 * booking has no staff until someone is assigned.
 */
export function BookingForm({
  meta,
  customers: storedCustomers,
  dayDates,
  maxNumber,
}: {
  meta: PageMeta;
  customers: CustomerChoice[];
  dayDates: DayDates;
  /** The highest stored booking number. */
  maxNumber: number;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const { toast } = useToast();
  const { baseline, changes, addBooking } = useSession();
  const customers = useCustomerChoices(storedCustomers);
  const formId = useId();
  const today = dayDates.today;
  const tomorrow = dayDates.tomorrow;
  const presetStatus = parseEnum(params.get('status') ?? undefined, BOOKING_STATUSES);

  // ?customer= and ?service= (a customer's page and its suggestions) fill in the booking.
  const preset = customers.find((c) => c.id === params.get('customer'));
  const presetService = parseEnum(params.get('service') ?? undefined, BOOKING_SERVICES);
  const presetSite = preset?.sites.length === 1 ? preset.sites[0] : undefined;
  const [customerId, setCustomerId] = useState(preset?.id ?? '');
  const [siteId, setSiteId] = useState(presetSite?.id ?? '');
  const [service, setService] = useState<ServiceId | ''>(
    presetService ?? presetSite?.service ?? '',
  );
  const [date, setDate] = useState(today);
  const [slot, setSlot] = useState('');
  const [urgency, setUrgency] = useState<BookingUrgency>('scheduled');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const customer = customers.find((c) => c.id === customerId);
  const site = customer?.sites.find((s) => s.id === siteId);
  const isToday = date === today;
  const slots = service ? SERVICE_SLOTS[service] : [];

  function changeCustomer(id: string) {
    setCustomerId(id);
    const next = customers.find((c) => c.id === id);
    // One site: pick it, and its usual service.
    const only = next?.sites.length === 1 ? next.sites[0] : undefined;
    setSiteId(only?.id ?? '');
    if (only && !service) setService(only.service);
  }

  function changeSite(id: string) {
    setSiteId(id);
    const next = customer?.sites.find((s) => s.id === id);
    if (next && !service) setService(next.service);
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!customerId) next.customer = 'Choose the customer.';
    if (!siteId) next.site = customerId ? 'Choose the site.' : 'Choose the customer first.';
    if (!service) next.service = 'Choose the service.';
    if (!DATE.test(date)) next.date = 'Enter the date.';
    else if (date < today) next.date = 'The date cannot be in the past.';
    else if (date > tomorrow)
      next.date = 'Bookings can be made for today or tomorrow, the days the board shows.';
    if (!slot) next.slot = 'Choose a start time.';
    else if (service && !SERVICE_SLOTS[service].includes(slot))
      next.slot = `${BOOKING_SERVICE_LABELS[service]} can start from ${slotWindow(service)}. Choose a time in that window.`;
    else if (isToday && slot <= baseline.now)
      next.slot = `${formatTime(slot)} has passed. Choose a later time.`;
    if (urgency === 'instant' && date !== today)
      next.urgency = 'An instant booking is for today. Change the date or choose Scheduled.';
    return next;
  }

  const errors: Errors = submitted ? validate() : {};

  function save() {
    setSubmitted(true);
    if (Object.keys(validate()).length > 0 || !customer || !site || !service) {
      toast({
        title: 'Check the booking',
        description: 'Some fields need attention.',
        variant: 'error',
      });
      focusFirstError(formId);
      return;
    }
    const booking: NewBooking = {
      id: nextBookingId(maxNumber, changes.bookings),
      customerId: customer.id,
      service,
      date,
      startTime: slot,
      staffIds: [],
      amount: SERVICE_PRICES[service],
      staffNeeded: site.staff,
      createdAt: `${today}T${baseline.now}`,
      status: 'new',
      urgent: urgency !== 'scheduled',
      urgency,
      siteId: site.id,
      notes: notes.trim() || undefined,
      customerName: customer.name,
      area: customer.area,
      address: site.address,
    };
    addBooking(booking);
    toast({
      title: `Booking ${bookingRef(booking.id)} added`,
      description: isToday
        ? 'In New on today’s board and on Assign staff.'
        : 'In New on tomorrow’s board.',
    });
    router.push(isToday ? '/bookings' : '/bookings?day=tomorrow');
  }

  return (
    <PageFrame
      scroll="page"
      header={
        <PageHeader
          breadcrumb={meta.breadcrumb}
          title={meta.title}
          subtitle={meta.subtitle}
          spacing="tight"
          phoneActions="bar"
          actions={
            <>
              <Button variant="secondary" href="/bookings">
                Cancel
              </Button>
              <Button type="submit" form={formId}>
                Save booking
              </Button>
            </>
          }
        />
      }
    >
      <form
        id={formId}
        noValidate
        aria-label="New booking"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        className="@container mt-[3px]"
      >
        <div className="grid items-start gap-[23px] @min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] phone:gap-3.5">
          <FormSection title="Customer and site">
            <div className="grid gap-3">
              <CustomerPicker
                customers={customers}
                value={customerId}
                onChange={changeCustomer}
                error={errors.customer}
              />
              <Field spacing="none" label="Site" error={errors.site}>
                {(p) => (
                  <Select
                    {...p}
                    tone="card"
                    disabled={!customer}
                    value={siteId}
                    placeholder={customer ? 'Choose a site' : 'Choose the customer first'}
                    onChange={(e) => changeSite(e.target.value)}
                    options={(customer?.sites ?? []).map((s) => ({ value: s.id, label: s.label }))}
                  />
                )}
              </Field>
              <div>
                <p className="text-xs font-semibold">Address</p>
                <p className="mt-1 text-[13px] text-muted">
                  {site ? site.address : 'Shows once a site is chosen.'}
                </p>
              </div>
            </div>
          </FormSection>

          <FormSection
            title="Schedule"
            description={
              presetStatus && presetStatus !== 'new'
                ? `A new booking starts in New, not ${BOOKING_STATUS_LABELS[presetStatus]}: it has no staff yet. Assign staff moves it on.`
                : 'Adds to the New column until staff is assigned.'
            }
          >
            <div className="grid gap-3">
              <Field spacing="none" label="Service" error={errors.service}>
                {(p) => (
                  <Select
                    {...p}
                    tone="card"
                    value={service}
                    placeholder="Choose a service"
                    onChange={(e) => setService(e.target.value as ServiceId)}
                    options={BOOKING_SERVICES.map((s) => ({
                      value: s,
                      label: BOOKING_SERVICE_LABELS[s],
                    }))}
                  />
                )}
              </Field>
              <div className="grid gap-3 @min-[560px]:grid-cols-2">
                <Field spacing="none" label="Date" hint="Today or tomorrow" error={errors.date}>
                  {(p) => (
                    <Input
                      {...p}
                      tone="card"
                      type="date"
                      min={today}
                      max={tomorrow}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                    />
                  )}
                </Field>
                <Field
                  spacing="none"
                  label="Start time"
                  hint={service ? slotWindow(service) : undefined}
                  error={errors.slot}
                >
                  {(p) => (
                    <Select
                      {...p}
                      tone="card"
                      disabled={!service}
                      value={slot}
                      placeholder={service ? 'Choose a time' : 'Choose the service first'}
                      onChange={(e) => setSlot(e.target.value)}
                      options={slots.map((t) => ({
                        value: t,
                        label: formatTime(t),
                        disabled: isToday && t <= baseline.now,
                      }))}
                    />
                  )}
                </Field>
              </div>
              <Field
                spacing="none"
                label="Urgency"
                hint={URGENCY_HINTS[urgency]}
                error={errors.urgency}
              >
                {(p) => (
                  <Select
                    {...p}
                    tone="card"
                    value={urgency}
                    onChange={(e) => setUrgency(e.target.value as BookingUrgency)}
                    options={URGENCIES.map((u) => ({ value: u, label: BOOKING_URGENCY_LABELS[u] }))}
                  />
                )}
              </Field>
              <Field spacing="none" label="Notes (optional)" hint="For the crew: access, contacts">
                {(p) => (
                  <Textarea
                    {...p}
                    tone="card"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                )}
              </Field>
              {service && (
                <p className="text-[11px] text-muted">
                  {formatINR(SERVICE_PRICES[service])} ·{' '}
                  {site
                    ? `${formatNumber(site.staff)} ${site.staff === 1 ? 'person' : 'people'} on the crew`
                    : 'crew size from the site'}
                </p>
              )}
            </div>
          </FormSection>
        </div>
      </form>
    </PageFrame>
  );
}
