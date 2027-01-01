import type { LiveStatus } from '@/types/live';

/** A person's circle on the map, in the list and in the key. */
export const STATUS_FILL: Record<LiveStatus, string> = {
  'on-the-way': 'bg-sky text-black',
  'on-site': 'bg-ink text-on-ink',
  available: 'bg-status-green-bg text-status-green',
  offline: 'bg-chip text-muted',
};
