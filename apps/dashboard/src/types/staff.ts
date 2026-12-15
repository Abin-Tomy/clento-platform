import type { PageInfo } from './list';

/** Where a person is at 14:10 today (15-staff). */
export type StaffStatus = 'on-duty' | 'on-the-way' | 'available' | 'on-leave';
/** One day of attendance: Mon to Fri so far this week. */
export type AttendanceDay = 'present' | 'absent' | 'off';
export type StaffDocument = 'id' | 'police';

export interface StaffMember {
  id: string;
  name: string;
  /** First name, shown under avatars. */
  shortName: string;
  role: string;
  onDutyToday: boolean;

  // Staff screen (15).
  /** Employee id, e.g. "ST-0142". */
  code: string;
  status: StaffStatus;
  /** Customer site the person is at or heading to; null when unassigned. */
  siteId: string | null;
  /** Percent over the last 30 days. */
  attendance: number;
  /** Average customer rating out of 5. */
  rating: number;
  phone: string;
  skills: string[];
  documents: StaffDocument[];
  /** ISO date. */
  joinedOn: string;
  /** Mon to today (Fri 4 Dec); Sat and Sun are still to come. */
  week: AttendanceDay[];
}

/** Staff page tabs (15). */
export type StaffTab = 'all' | 'on-duty' | 'on-leave' | 'supervisors' | 'drivers';

export interface StaffListQuery {
  tab: StaffTab;
  q: string;
  role: string | null;
  site: string | null;
  page: number;
  pageSize: number;
  selected: string | null;
  pageGiven: boolean;
}

export interface StaffRow {
  id: string;
  name: string;
  /** First name, shown under avatars (Overview). */
  shortName: string;
  role: string;
  code: string;
  status: StaffStatus;
  siteId: string | null;
  /** Customer name of the site, or "Unassigned". */
  siteName: string;
  attendance: number;
  rating: number;
  /** Completed bookings this person was assigned to, in the bookings data (last 30 days). */
  jobs30: number;
}

export interface StaffDetail extends StaffRow {
  /** "Feb 2025". */
  joined: string;
  phone: string;
  skills: string[];
  documents: StaffDocument[];
  week: AttendanceDay[];
}

export interface StaffList {
  rows: StaffRow[];
  info: PageInfo;
  counts: Record<StaffTab, number>;
  selected: StaffDetail | null;
}

export interface StaffSummary {
  total: number;
  /** Distinct customer sites staff are at or heading to. */
  sites: number;
  roles: string[];
  /** Sites people are at, for the Site filter. */
  siteOptions: { id: string; name: string }[];
}
