'use client';

import { useSearchParams } from 'next/navigation';
import type { AssignStaffData } from '@/types/assign';
import { AssignStaffBoard } from './AssignStaffBoard';

/**
 * Reads ?b= in the browser, so the page stays prerendered: the static HTML shows the first
 * booking (the Suspense fallback), then this takes over with the booking from the URL. An
 * unknown id falls back to the first booking.
 */
export function AssignStaffFromUrl({ data }: { data: AssignStaffData }) {
  const id = useSearchParams().get('b');
  return <AssignStaffBoard data={data} initialId={id} />;
}
