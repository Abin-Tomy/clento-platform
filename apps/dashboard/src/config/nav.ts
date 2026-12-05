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
  UsersThree,
  Wallet,
  Warehouse,
} from '@phosphor-icons/react/ssr';
import type { NavAction, NavGroup, NavItem } from '@/types/nav';

export const NAV_ICON_SIZE = 22;
/** Closed rail icons are larger: ~20px glyphs in 09-products.png. */
export const NAV_ICON_SIZE_CLOSED = 24;
export const NAV_ICON_WEIGHT = 'duotone';

/** Closed rail only, above the first group. Opens nothing yet. */
export const NAV_SEARCH: NavAction = { label: 'Search', icon: MagnifyingGlass };

/** Open rail footer only. No action yet. TODO(auth): sign out once auth exists. */
export const NAV_SIGN_OUT: NavAction = { label: 'Sign out', icon: SignOut };

/**
 * Bottom of the closed rail: opens the full menu (02-navigation). The reference draws it with
 * the same arrow-out-of-a-box glyph as sign out.
 */
export const NAV_EXPAND: NavAction = { label: 'Expand menu', icon: SignOut };

// Badge counts are hard-coded placeholders until the data layer exists.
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
      // Bookings 24 = today's open bookings, i.e. new + assigned + in progress (3 + 9 + 12);
      // getBookingSummary().open in src/lib/data/bookings.ts gives the same number.
      // TODO(data): feed this badge from getBookingSummary() instead of hard-coding it.
      { label: 'Bookings', href: '/bookings', icon: CalendarCheck, badge: 24 },
      { label: 'Contracts', href: '/contracts', icon: FileText },
    ],
  },
  {
    label: 'Store',
    items: [
      { label: 'Orders', href: '/orders', icon: Tray, badge: 12 },
      { label: 'Products', href: '/products', icon: Package },
      { label: 'Inventory', href: '/inventory', icon: Warehouse, badge: 5 },
      { label: 'Purchase orders', href: '/purchase-orders', icon: Truck },
    ],
  },
  {
    label: 'People',
    items: [
      { label: 'Customers', href: '/customers', icon: UserCircle },
      { label: 'Staff', href: '/staff', icon: UsersThree },
      { label: 'Complaints', href: '/complaints', icon: Headset, badge: 3 },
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
