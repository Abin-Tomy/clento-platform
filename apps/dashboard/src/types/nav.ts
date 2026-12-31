import type { Icon } from '@phosphor-icons/react';
import type { PermissionArea } from './team';

export interface NavItem {
  label: string;
  href: string;
  icon: Icon;
  /**
   * The permission area the page belongs to (Settings, role permissions). The rail hides the
   * item from admins without it. No area: every admin sees it.
   */
  area?: PermissionArea;
  /** Which data-layer count to show as the badge (getNavBadges). */
  badgeKey?: NavBadgeKey;
  /**
   * Fixed count, only for sections whose data does not exist yet. Shown as a dot (closed rail)
   * or a pill (open rail), like a badgeKey count.
   */
  badge?: number;
}

/** Rail badges fed from the data layer. */
export type NavBadgeKey = 'bookings' | 'orders' | 'inventory' | 'complaints';

/** Counts that need attention, per badge key. */
export type NavBadges = Record<NavBadgeKey, number>;

export interface NavGroup {
  label: string;
  /** The name is only for screen readers: a group of one needs no heading. */
  hideLabel?: boolean;
  items: NavItem[];
}

/** A rail entry that is a button, not a route (search, sign out). */
export interface NavAction {
  label: string;
  icon: Icon;
}
