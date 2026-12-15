import { Suspense } from 'react';
import type { Metadata } from 'next';
import { BookingForm } from '@/components/bookings/BookingForm';
import { BookingFormLoading } from '@/components/skeletons/pages';
import { getPageMeta } from '@/config/pages';
import { getBookingsData, maxBookingNumber } from '@/lib/data/bookings';
import { getCustomerChoices } from '@/lib/data/customers';

const meta = getPageMeta('/bookings/new');

export const metadata: Metadata = { title: meta.title };

/*
 * New booking (step 20). Static: ?status= (a board column's + button) is read in the browser,
 * below a Suspense boundary. Saving keeps the booking for the session only.
 */
export default async function NewBookingPage() {
  const [customers, { dayDates }] = await Promise.all([getCustomerChoices(), getBookingsData()]);
  return (
    <Suspense fallback={<BookingFormLoading />}>
      <BookingForm
        meta={meta}
        customers={customers}
        dayDates={dayDates}
        maxNumber={maxBookingNumber()}
      />
    </Suspense>
  );
}
