import { cn } from '@/lib/cn';
import { FOCUS_WITHIN_RING } from '@/lib/ui';

/**
 * Where a list control sits. page: mist pill on the white page (05-bookings).
 * card: white pill on a card surface (07-orders, 09-products).
 */
export type ListSurface = 'page' | 'card';

/** 36px borderless pill with a muted label, shared by ListSearch and ListSelect. */
export function listControlShell(surface: ListSurface) {
  return cn(
    'relative flex h-9 items-center rounded-full text-[13px] text-muted',
    surface === 'page' ? 'bg-mist' : 'bg-white',
    FOCUS_WITHIN_RING,
  );
}
