/*
 * Staff rules shared by the server data layer and the browser (the Staff page filters its rows
 * here, so people added in this session show with the stored ones). Pure functions over plain
 * records: no mock imports and no 'server-only'.
 */
import type {
  CustomerStaff,
  CustomerStaffChange,
  CustomerStaffTab,
  StaffDetail,
  StaffGroup,
  StaffRow,
  StaffStatus,
  StaffSummary,
  StaffTab,
} from '@/types/staff';

export const STAFF_TABS: readonly StaffTab[] = [
  'all',
  'on-duty',
  'on-leave',
  'supervisors',
  'drivers',
];
export const STAFF_TAB_LABELS: Record<StaffTab, string> = {
  all: 'All staff',
  'on-duty': 'On duty',
  'on-leave': 'On leave',
  supervisors: 'Supervisors',
  drivers: 'Drivers',
};

/** Roles counted as supervisors and drivers for the tabs. */
const SUPERVISOR_ROLES = ['Housekeeping lead'];
export const DRIVER_ROLE = 'Driver';
/** Drivers and store packers do not clean, so Assign staff leaves them out. */
export const NON_CLEANING_ROLES = [DRIVER_ROLE, 'Store packer'];

/** The usual skills of each role, in the stored people's words: what Add staff starts with. */
export const ROLE_SKILLS: Record<string, readonly string[]> = {
  Housekeeper: ['Housekeeping', 'Bed setting', 'Pantry care'],
  'Housekeeping lead': ['Housekeeping', 'Floor machines', 'Team lead'],
  'Deep-cleaning specialist': ['Deep cleaning', 'Floor machines', 'Upholstery'],
  'Washroom technician': ['Washroom care', 'Plumbing basics'],
  'Store packer': ['Packing', 'Stock counts'],
  Driver: ['Two-wheeler', 'Four-wheeler', 'Cash on delivery'],
};
export const STAFF_ROLES = Object.keys(ROLE_SKILLS);
export const STAFF_SKILLS = [...new Set(Object.values(ROLE_SKILLS).flat())];

/** Skills as the panel lists them: "Housekeeping, floor machines, team lead". */
export const skillList = (skills: readonly string[]) =>
  skills.map((s, i) => (i === 0 ? s : s.charAt(0).toLowerCase() + s.slice(1)));

const STATUS_ORDER: StaffStatus[] = ['on-duty', 'on-the-way', 'available', 'on-leave'];

/** On duty first, then by employee id. */
export const byStatusThenCode = (a: StaffRow, b: StaffRow) =>
  STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.code.localeCompare(b.code);

export const IN_STAFF_TAB: Record<StaffTab, (r: StaffRow) => boolean> = {
  all: () => true,
  'on-duty': (r) => r.status === 'on-duty',
  'on-leave': (r) => r.status === 'on-leave',
  supervisors: (r) => SUPERVISOR_ROLES.includes(r.role),
  drivers: (r) => r.role === DRIVER_ROLE,
};

/** The Site filter's value for people without a site. */
export const UNASSIGNED = 'unassigned';

export interface StaffFilter {
  /** Name, role, employee id or site. Trimmed; '' for none. */
  q: string;
  role: string | null;
  /** A site id, 'unassigned', or null for any. */
  site: string | null;
}

export function filterStaff<T extends StaffRow>(rows: T[], { q, role, site }: StaffFilter): T[] {
  const needle = q.toLowerCase();
  return rows.filter(
    (r) =>
      (needle === '' ||
        [r.name, r.role, r.code, r.siteName].some((t) => t.toLowerCase().includes(needle))) &&
      (role === null || r.role === role) &&
      (site === null || (site === UNASSIGNED ? r.siteId === null : r.siteId === site)),
  );
}

export function staffCounts(rows: StaffRow[]): Record<StaffTab, number> {
  return Object.fromEntries(
    STAFF_TABS.map((tab) => [tab, rows.filter(IN_STAFF_TAB[tab]).length]),
  ) as Record<StaffTab, number>;
}

/** Figures for the header and the choices of the Role and Site filters. */
export function staffSummary(rows: StaffRow[]): StaffSummary {
  const placed = new Map(
    rows.flatMap((r) => (r.siteId === null ? [] : [[r.siteId, r.siteName] as const])),
  );
  return {
    total: rows.length,
    sites: placed.size,
    roles: [...new Set(rows.map((r) => r.role))].sort(),
    siteOptions: [...placed]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  };
}

/** The next record id and employee id after the ones in use: "stf-21" and "ST-0159". */
export function nextStaffIds(rows: Pick<StaffDetail, 'id' | 'code'>[]): {
  id: string;
  code: string;
} {
  const next = (values: string[], prefix: string) =>
    Math.max(0, ...values.map((v) => Number(v.replace(prefix, '')) || 0)) + 1;
  return {
    id: `stf-${String(
      next(
        rows.map((r) => r.id),
        'stf-',
      ),
    ).padStart(2, '0')}`,
    code: `ST-${String(
      next(
        rows.map((r) => r.code),
        'ST-',
      ),
    ).padStart(4, '0')}`,
  };
}

/** The two lists of the Staff page: ?group=customer shows the second. */
export const STAFF_GROUPS: readonly StaffGroup[] = ['clento', 'customer'];
export const STAFF_GROUP_LABELS: Record<StaffGroup, string> = {
  clento: 'Clento staff',
  customer: 'Customers’ staff',
};

/** "Morning" before 9, "Day" before 12, then "Evening". */
export const shiftName = (start: string) =>
  start < '09:00' ? 'Morning' : start < '12:00' ? 'Day' : 'Evening';

export const CUSTOMER_STAFF_TABS: readonly CustomerStaffTab[] = [
  'all',
  'not-enrolled',
  'to-invite',
  'invited',
  'interested',
];
export const CUSTOMER_STAFF_TAB_LABELS: Record<CustomerStaffTab, string> = {
  all: 'All',
  'not-enrolled': 'Not enrolled',
  'to-invite': 'Ready to invite',
  invited: 'Invited',
  interested: 'Interested',
};

/** Enrolled in the staff app first, then invited: nobody is asked before they enrolled. */
export const canInvite = (p: Pick<CustomerStaff, 'enrolledOn' | 'invitation'>) =>
  p.enrolledOn !== null &&
  (p.invitation.status === 'not-sent' || p.invitation.status === 'declined');

export function inCustomerStaffTab(p: CustomerStaff, tab: CustomerStaffTab): boolean {
  if (tab === 'all') return true;
  if (tab === 'not-enrolled') return p.enrolledOn === null;
  if (tab === 'to-invite') return p.enrolledOn !== null && p.invitation.status === 'not-sent';
  return p.invitation.status === (tab === 'invited' ? 'sent' : 'interested');
}

export function customerStaffMatches(p: CustomerStaff, q: string): boolean {
  const needle = q.trim().toLowerCase();
  return (
    !needle ||
    [p.name, p.role, p.customerName, p.phone].some((t) => t.toLowerCase().includes(needle))
  );
}

/** The stored people with this session's enrolments and invitations. */
export const withStaffChanges = (
  people: CustomerStaff[],
  changes: Record<string, CustomerStaffChange>,
): CustomerStaff[] => people.map((p) => (changes[p.id] ? { ...p, ...changes[p.id] } : p));

/** What the invitation says, ready to edit. */
export const invitationMessage = (p: Pick<CustomerStaff, 'name' | 'customerName'>) =>
  [
    `Hello ${p.name.split(' ')[0]},`,
    `You are enrolled in the Clento staff app through ${p.customerName}. Would you like to work with Clento too?`,
    'Reply YES if you are interested, or NO if not.',
  ].join('\n\n');
