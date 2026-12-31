import { cn } from '@/lib/cn';
import { FOCUS_WITHIN_RING } from '@/lib/ui';

/**
 * Where a list control sits. page: mist pill on the white page (05-bookings).
 * card: white pill on a card surface (07-orders, 09-products), with an ice hairline so it
 * reads on the card's near-white gradient.
 */
export type ListSurface = 'page' | 'card';

/** 36px pill with a muted label, shared by ListSearch and ListSelect. */
export function listControlShell(surface: ListSurface) {
  return cn(
    'relative flex h-9 touch:h-11 items-center rounded-full text-[13px] text-muted',
    surface === 'page'
      ? 'bg-mist'
      : 'border border-ice bg-surface transition-colors hover:border-sky',
    FOCUS_WITHIN_RING,
  );
}
