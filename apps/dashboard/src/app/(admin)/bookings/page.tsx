import { Suspense } from 'react';
import type { Metadata } from 'next';
import { BookingsFromUrl, BookingsView } from '@/components/bookings/BookingsView';
import { getPageMeta } from '@/config/pages';
import { getBookingsData } from '@/lib/data/bookings';

const meta = getPageMeta('/bookings');

export const metadata: Metadata = { title: meta.title };

/*
 * Service bookings (05). Static: the views read ?view=, ?day=, ?service=, ?q=, ?b=,
 * ?status= and ?page= in the browser and merge the bookings made in this session. The static
 * HTML is today's board (the Suspense fallback) until the URL is read.
 */
export default async function BookingsPage() {
  const { rows, dayDates, areas } = await getBookingsData();
  const props = {
    meta,
    rows,
    dayDates,
    areas,
  };
  return (
    <Suspense fallback={<BookingsView {...props} search="" />}>
      <BookingsFromUrl {...props} />
    </Suspense>
  );
}
