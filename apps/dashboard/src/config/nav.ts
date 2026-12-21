/*
 * Single source of truth for the rail (closed and open versions) and page titles.
 * Icons come from the /ssr entry so this file is safe to import from server components too.
 */
import {
  CalendarCheck,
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
import type { PermissionArea } from '@/types/team';

export const NAV_ICON_SIZE = 22;
/** Closed rail icons: 22px, lighter than the 24px of 09-products so the column reads less dense. */
export const NAV_ICON_SIZE_CLOSED = 22;
export const NAV_ICON_WEIGHT = 'duotone';

/** Closed rail above the first group, and the open rail's search pill: opens quick search. */
export const NAV_SEARCH: NavAction = { label: 'Search', icon: MagnifyingGlass };

/** Sign out (rail footer, both states): ends the session and opens /login. */
export const NAV_SIGN_OUT: NavAction = { label: 'Sign out', icon: SignOut };

/** Rail toggle (the logo in both states, or the [ key): keeps the menu open or collapses it. */
export const NAV_COLLAPSE_LABEL = 'Collapse menu';
export const NAV_EXPAND_LABEL = 'Expand menu';

/// badgeKey: the count comes from getNavBadges() (src/lib/data/nav.ts), passed to the Rail.
export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      // Analytics comes in a later phase; until then it is not in the menu.
      { label: 'Overview', href: '/overview', icon: SquaresFour },
    ],
  },
  {
    label: 'Services',
    items: [
      {
        label: 'Bookings',
        href: '/bookings',
        icon: CalendarCheck,
        badgeKey: 'bookings',
        area: 'bookings',
      },
      // 02-navigation's menu structure lists it here, although its drawn rails leave it out.
      { label: 'Assign staff', href: '/assign-staff', icon: UserPlus, area: 'bookings' },
      { label: 'Contracts', href: '/contracts', icon: FileText, area: 'contracts' },
    ],
  },
  {
    label: 'Store',
    items: [
      { label: 'Orders', href: '/orders', icon: Tray, badgeKey: 'orders', area: 'orders' },
      { label: 'Products', href: '/products', icon: Package, area: 'products' },
      {
        label: 'Inventory',
        href: '/inventory',
        icon: Warehouse,
        badgeKey: 'inventory',
        area: 'inventory',
      },
      { label: 'Goods received', href: '/goods-received', icon: Truck, area: 'inventory' },
    ],
  },
  {
    label: 'People',
    items: [
      { label: 'Customers', href: '/customers', icon: UserCircle, area: 'customers' },
      { label: 'Staff', href: '/staff', icon: UsersThree, area: 'staff' },
      {
        label: 'Complaints',
        href: '/complaints',
        icon: Headset,
        badgeKey: 'complaints',
        area: 'complaints',
      },
    ],
  },
  {
    label: 'Business',
    items: [
      { label: 'Finance', href: '/finance', icon: Wallet, area: 'finance' },
      { label: 'Settings', href: '/settings', icon: Gear, area: 'settings' },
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

/** The groups with only the items these permissions open; groups left empty are dropped. */
export function navFor(groups: NavGroup[], permissions: readonly PermissionArea[]): NavGroup[] {
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => i.area === undefined || permissions.includes(i.area)),
    }))
    .filter((g) => g.items.length > 0);
}
