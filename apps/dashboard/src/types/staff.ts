/** Where a person is at 14:10 today (15-staff). */
export type StaffStatus = 'on-duty' | 'on-the-way' | 'available' | 'on-leave';
/** One day of attendance: Mon to Fri so far this week. before: they had not joined yet. */
export type AttendanceDay = 'present' | 'absent' | 'off' | 'before';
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
  /** null: joined too recently to have a figure. */
  attendance: number | null;
  /** null: no ratings yet. */
  rating: number | null;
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

export interface StaffSummary {
  total: number;
  /** Distinct customer sites staff are at or heading to. */
  sites: number;
  roles: string[];
  /** Sites people are at, for the Site filter. */
  siteOptions: { id: string; name: string }[];
}

/** What a shift was for. Customers pick it in their app. */
export type WorkSection =
  | 'Cleaning'
  | 'Grooming'
  | 'Washroom'
  | 'Pantry'
  | 'Laundry'
  | 'Deep cleaning'
  | 'Supervision'
  | 'Packing'
  | 'Delivery';

/** What the sample photos of a shift show: two pairs for each (public/mock/work). */
export type WorkScene = 'floor' | 'washroom' | 'pantry' | 'room' | 'glass';

/** done, missed (absent), in-progress (now) or upcoming. */
export type ShiftState = 'done' | 'missed' | 'in-progress' | 'upcoming';

/** One shift as stored (src/mocks/staffProfiles.ts). */
export interface ShiftRecord {
  date: string;
  /** HH:MM, 24-hour. */
  start: string;
  end: string;
  section: WorkSection;
  /** The customer's site; null for warehouse and delivery shifts. */
  siteId: string | null;
  state: ShiftState;
  /** Pictures taken before and after the work; null when none were asked for. */
  scene: WorkScene | null;
}

export interface StaffShift extends Omit<ShiftRecord, 'siteId'> {
  id: string;
  /** "Morning", "Day" or "Evening", from the start time. */
  name: string;
  /** Customer name, or "Clento warehouse". */
  place: string;
  /** Who gave them the shift: the customer (from the customer app), or Clento. */
  assignedBy: string;
  /** The assigner is a customer, in the customer app. */
  byCustomer: boolean;
}

/** General details kept about a person. */
export interface StaffFacts {
  email: string;
  address: string;
  bornOn: string;
  bloodGroup: string;
  languages: string[];
  /** Years of work before and with Clento. */
  experience: number;
  emergency: { name: string; relation: string; phone: string };
}

export interface StaffProfileRecord extends StaffFacts {
  staffId: string;
  shifts: ShiftRecord[];
}

/** Everything the staff page of one person shows. facts null: added here, nothing filled in. */
export interface StaffProfile {
  person: StaffDetail;
  facts: StaffFacts | null;
  shifts: StaffShift[];
  /** Set for a customer's own staff. */
  customerStaff: CustomerStaff | null;
}

export type InviteChannel = 'whatsapp' | 'email';

/**
 * Clento's question whether they want to work with Clento too. It can go out once they are
 * enrolled in the staff app.
 */
export type InvitationStatus = 'not-sent' | 'sent' | 'interested' | 'declined';

export interface StaffInvitation {
  status: InvitationStatus;
  channel: InviteChannel | null;
  /** ISO date it was sent; null while it was not. */
  sentOn: string | null;
}

/** Someone a customer added as their own worker, in the customer app. */
export interface CustomerStaffRecord {
  id: string;
  name: string;
  role: string;
  phone: string;
  email: string;
  customerId: string;
  siteId: string;
  /** ISO date the customer added them. */
  addedOn: string;
  /** ISO date they enrolled in the Clento staff app; null: not yet. */
  enrolledOn: string | null;
  invitation: StaffInvitation;
  skills: string[];
  documents: StaffDocument[];
  rating: number | null;
}

export interface CustomerStaff extends CustomerStaffRecord {
  customerName: string;
  siteName: string;
}

/** What this session changed about a customer's staff member. */
export type CustomerStaffChange = Pick<CustomerStaffRecord, 'enrolledOn' | 'invitation'>;

export type CustomerStaffTab = 'all' | 'not-enrolled' | 'to-invite' | 'invited' | 'interested';

/** Clento's own workers, or the ones customers added themselves. */
export type StaffGroup = 'clento' | 'customer';
