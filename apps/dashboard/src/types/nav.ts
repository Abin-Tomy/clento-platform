import type { Icon } from '@phosphor-icons/react';

export interface NavItem {
  label: string;
  href: string;
  icon: Icon;
  /** Count of items that need attention. Shown as a dot (closed rail) or a pill (open rail). */
  badge?: number;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** A rail entry that is a button, not a route (search, sign out). */
export interface NavAction {
  label: string;
  icon: Icon;
}
