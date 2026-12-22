import { cn } from '@/lib/cn';
import { FOCUS_WITHIN_RING } from '@/lib/ui';

/**
 * Where a list control sits. page: mist pill on the white page (05-bookings).
 * card: white pill on a card surface (07-orders, 09-products), with a pale-strong hairline so it
 * reads on the card's near-white gradient.
 */
export type ListSurface = 'page' | 'card';

/** 36px pill with a muted label, shared by ListSearch and ListSelect. */
export function listControlShell(surface: ListSurface) {
  return cn(
    'relative flex h-9 phone:h-11 items-center rounded-full text-[13px] text-muted',
    surface === 'page'
      ? 'bg-mist'
      : 'border border-pale-strong bg-white transition-colors hover:border-lavender',
    FOCUS_WITHIN_RING,
  );
}
