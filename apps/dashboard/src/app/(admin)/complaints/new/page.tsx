import { Suspense } from 'react';
import type { Metadata } from 'next';
import { TicketForm } from '@/components/complaints/TicketForm';
import { TicketFormLoading } from '@/components/skeletons/pages';
import { getPageMeta } from '@/config/pages';
import { getBookingsData } from '@/lib/data/bookings';
import { getComplaints, getTicketSubjects } from '@/lib/data/complaints';
import { getCustomerChoices } from '@/lib/data/customers';

const meta = getPageMeta('/complaints/new');

export const metadata: Metadata = { title: meta.title };

/*
 * New ticket. Static: ?booking= is read in the browser, below a Suspense boundary. Saving keeps
 * the ticket for the session only.
 */
export default async function NewTicketPage() {
  const [customers, subjects, { dayDates }, { tickets, me }] = await Promise.all([
    getCustomerChoices(),
    getTicketSubjects(),
    getBookingsData(),
    getComplaints(),
  ]);
  return (
    <Suspense fallback={<TicketFormLoading />}>
      <TicketForm
        meta={meta}
        customers={customers}
        bookings={subjects.bookings}
        orders={subjects.orders}
        dayDates={dayDates}
        ids={tickets.map((t) => t.id)}
        me={me}
      />
    </Suspense>
  );
}
