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
  MapTrifold,
  Package,
  SignOut,
  SquaresFour,
  Storefront,
  Tag,
  Tray,
  Truck,
  UserCircle,
  UserPlus,
  UsersThree,
  Wallet,
  Warehouse,
} from '@phosphor-icons/react/ssr';
import type { NavAction, NavGroup, NavItem } from '@/types/nav';
import type { PermissionArea, TeamRole } from '@/types/team';

export const NAV_ICON_SIZE = 22;
/** Closed rail icons: 22px, lighter than the 24px of 09-products so the column reads less dense. */
export const NAV_ICON_SIZE_CLOSED = 22;
export const NAV_ICON_WEIGHT = 'duotone';

/** Closed rail above the first group, and the open rail's search pill: opens quick search. */
export const NAV_SEARCH: NavAction = { label: 'Search', icon: MagnifyingGlass };

/** Sign out (rail footer, both states): ends the session and opens /login. */
export const NAV_SIGN_OUT: NavAction = { label: 'Sign out', icon: SignOut };

/** Where the logo goes. */
export const NAV_HOME = '/overview';

/**
 * Each role's first page. Overview shows the whole company's figures, so a Store manager starts
 * at their store instead, and Sales and Calls at the customers.
 */
export function homeOf(role: TeamRole): { href: string; label: string } {
  if (role === 'store') return { href: '/stores', label: 'your store' };
  if (role === 'sales' || role === 'calls') return { href: '/customers', label: 'Customers' };
  return { href: NAV_HOME, label: 'Overview' };
}

/** Rail toggle (the sidebar button, or the [ key): keeps the menu open or collapses it. */
export const NAV_COLLAPSE_LABEL = 'Collapse menu';
export const NAV_EXPAND_LABEL = 'Keep menu open';

/// badgeKey: the count comes from getNavBadges() (src/lib/data/nav.ts), passed to the Rail.
export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    hideLabel: true,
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
    label: 'Sales & finance',
    items: [
      { label: 'Orders', href: '/orders', icon: Tray, badgeKey: 'orders', area: 'orders' },
      { label: 'Discounts', href: '/discounts', icon: Tag, area: 'discounts' },
      { label: 'Finance', href: '/finance', icon: Wallet, area: 'finance' },
    ],
  },
  {
    label: 'Stock',
    items: [
      { label: 'Products', href: '/products', icon: Package, area: 'products' },
      {
        label: 'Inventory',
        href: '/inventory',
        icon: Warehouse,
        badgeKey: 'inventory',
        area: 'inventory',
      },
      // The physical shops. A store manager sees only their own (src/lib/data/storeRules.ts).
      { label: 'Stores', href: '/stores', icon: Storefront, area: 'stores' },
      // Vendor details, goods received and purchase orders, one tab each.
      { label: 'Vendors', href: '/vendors', icon: Truck, area: 'inventory' },
    ],
  },
  {
    label: 'People',
    items: [
      { label: 'Customers', href: '/customers', icon: UserCircle, area: 'customers' },
      { label: 'Staff', href: '/staff', icon: UsersThree, area: 'staff' },
      // Everyone on duty. Watching where people are is for those who manage them.
      { label: 'Live map', href: '/live-map', icon: MapTrifold, area: 'staff' },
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
    label: 'Account',
    items: [{ label: 'Settings', href: '/settings', icon: Gear, area: 'settings' }],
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

/** Pages that need more than the area of the menu item they are under. */
const PAGE_AREAS: { href: string; area: PermissionArea }[] = [
  { href: '/customers/new', area: 'customer-sales' },
];

/** The area a page needs, from its address; undefined when everyone may open it. */
export function areaOf(href: string): PermissionArea | undefined {
  const path = href.split(/[?#]/)[0];
  const own = PAGE_AREAS.find((p) => isActive(path, p.href));
  return own?.area ?? NAV_GROUPS.flatMap((g) => g.items).find((i) => isActive(path, i.href))?.area;
}

/**
 * The groups with only the items these permissions open, and Overview only for the roles whose
 * first page it is; groups left empty are dropped.
 */
export function navFor(
  groups: NavGroup[],
  permissions: readonly PermissionArea[],
  home: string,
): NavGroup[] {
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter(
        (i) =>
          (i.area === undefined || permissions.includes(i.area)) &&
          (i.href !== NAV_HOME || home === NAV_HOME),
      ),
    }))
    .filter((g) => g.items.length > 0);
}
