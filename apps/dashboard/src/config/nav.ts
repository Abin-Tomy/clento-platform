/*
 * Single source of truth for the rail (closed and open versions) and page titles.
 * Icons come from the /ssr entry so this file is safe to import from server components too.
 */
import {
  CalendarCheck,
  ChartLineUp,
  FileText,
  Gear,
  Headset,
  MagnifyingGlass,
  Package,
  SignOut,
  SquaresFour,
  Tray,
  Truck,
  UserCircle,
  UserPlus,
  UsersThree,
  Wallet,
  Warehouse,
} from '@phosphor-icons/react/ssr';
import type { NavAction, NavGroup, NavItem } from '@/types/nav';

export const NAV_ICON_SIZE = 22;
/** Closed rail icons are larger: ~20px glyphs in 09-products.png. */
export const NAV_ICON_SIZE_CLOSED = 24;
export const NAV_ICON_WEIGHT = 'duotone';

/** Closed rail above the first group, and the open rail's search pill: opens quick search. */
export const NAV_SEARCH: NavAction = { label: 'Search', icon: MagnifyingGlass };

/** Open rail footer only. No action yet. TODO(auth): sign out once auth exists. */
export const NAV_SIGN_OUT: NavAction = { label: 'Sign out', icon: SignOut };

/** Rail toggles (step 14): the open rail's header button and the closed rail's edge button. */
export const NAV_COLLAPSE_LABEL = 'Collapse menu';
export const NAV_EXPAND_LABEL = 'Expand menu';

/// badgeKey: the count comes from getNavBadges() (src/lib/data/nav.ts), passed to the Rail.
export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { label: 'Overview', href: '/overview', icon: SquaresFour },
      { label: 'Analytics', href: '/analytics', icon: ChartLineUp },
    ],
  },
  {
    label: 'Services',
    items: [
      { label: 'Bookings', href: '/bookings', icon: CalendarCheck, badgeKey: 'bookings' },
      // 02-navigation's menu structure lists it here, although its drawn rails leave it out.
      { label: 'Assign staff', href: '/assign-staff', icon: UserPlus },
      { label: 'Contracts', href: '/contracts', icon: FileText },
    ],
  },
  {
    label: 'Store',
    items: [
      { label: 'Orders', href: '/orders', icon: Tray, badgeKey: 'orders' },
      { label: 'Products', href: '/products', icon: Package },
      { label: 'Inventory', href: '/inventory', icon: Warehouse, badgeKey: 'inventory' },
      { label: 'Purchase orders', href: '/purchase-orders', icon: Truck },
    ],
  },
  {
    label: 'People',
    items: [
      { label: 'Customers', href: '/customers', icon: UserCircle },
      { label: 'Staff', href: '/staff', icon: UsersThree },
      { label: 'Complaints', href: '/complaints', icon: Headset, badgeKey: 'complaints' },
    ],
  },
  {
    label: 'Business',
    items: [
      { label: 'Finance', href: '/finance', icon: Wallet },
      { label: 'Settings', href: '/settings', icon: Gear },
    ],
  },
];

/**
 * Pinned to the rail's bottom block with sign out (step 14), so they stay visible at every
 * height while the groups above scroll. They stay in NAV_GROUPS for page titles.
 */
export const NAV_FOOTER_HREFS: readonly string[] = ['/settings'];

/** NAV_GROUPS without the footer items: what the rail's scrolling middle region lists. */
export const NAV_MIDDLE_GROUPS: NavGroup[] = NAV_GROUPS.map((g) => ({
  ...g,
  items: g.items.filter((i) => !NAV_FOOTER_HREFS.includes(i.href)),
})).filter((g) => g.items.length > 0);

/** The footer items, in NAV_FOOTER_HREFS order. */
export const NAV_FOOTER: NavItem[] = NAV_FOOTER_HREFS.flatMap((href) =>
  NAV_GROUPS.flatMap((g) => g.items.filter((i) => i.href === href)),
);

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function findNavItem(href: string): { group: NavGroup; item: NavItem } | undefined {
  for (const group of NAV_GROUPS) {
    const item = group.items.find((i) => i.href === href);
    if (item) return { group, item };
  }
  return undefined;
}
