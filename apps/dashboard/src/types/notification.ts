import type { PermissionArea } from './team';

export type NotificationKind = 'booking' | 'order' | 'stock' | 'complaint';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  /** "10 min ago", from the fixed clock. */
  ago: string;
  /** Second half of the meta line: a customer, "12 left" or a priority. */
  context: string;
  href: string;
  /** Needed on top of the page it opens, e.g. a part of the customer pages. */
  area?: PermissionArea;
  /** Happened today. Earlier ones count as already seen. */
  unread: boolean;
}
