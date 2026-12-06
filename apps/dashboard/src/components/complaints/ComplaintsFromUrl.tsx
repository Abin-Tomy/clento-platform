'use client';

import { useSearchParams } from 'next/navigation';
import type { ComplaintData } from '@/types/complaint';
import { ComplaintsBoard } from './ComplaintsBoard';

/**
 * Reads ?status= and ?c= in the browser, so the page stays prerendered: the static HTML shows
 * the Open tab and its first ticket (the Suspense fallback). Unknown values fall back.
 */
export function ComplaintsFromUrl({ data }: { data: ComplaintData }) {
  const params = useSearchParams();
  return (
    <ComplaintsBoard data={data} params={{ status: params.get('status'), c: params.get('c') }} />
  );
}
