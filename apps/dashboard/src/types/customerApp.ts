import type { ServiceId } from './booking';
import type { Complaint } from './complaint';
import type { ContractRow } from './contract';
import type { CustomerDetail } from './customer';
import type { AttendanceDay, StaffShift, WorkScene } from './staff';

/*
 * What a customer tells Clento when they sign up in the customer app (their business details) and
 * what they run there: property, cleaning tasks, their housekeeping team, materials and reports.
 * The app is not built, so all of it is sample data for now.
 */

export type Industry =
  | 'hotel'
  | 'hospital'
  | 'clinic'
  | 'restaurant'
  | 'school'
  | 'office'
  | 'commercial-building'
  | 'gym'
  | 'apartments'
  | 'factory'
  | 'shop'
  | 'other';

/** One answer: a number, yes or no, or one of a question's options. */
export type Answer = number | boolean | string;
/** By question key. A question without an entry was not answered. */
export type Answers = Record<string, Answer>;

export type QuestionGroup = 'building' | 'spaces' | 'people' | 'cleaning';

/** Where a kind of room is in a building, to lay the answers out floor by floor. */
export type RoomPlace = 'ground' | 'upper' | 'every' | 'outside';

/** One sign-up question. Each industry has its own list (lib/data/industryRules.ts). */
export interface Question {
  key: string;
  group: QuestionGroup;
  /** As asked: "Guest rooms". */
  label: string;
  type: 'number' | 'yes-no' | 'choice';
  options?: string[];
  /** After a number: "sq ft", "a day". */
  unit?: string;
  hint?: string;
  /** Counts of rooms: what one is called, and where they are. */
  room?: { name: string; place: RoomPlace };
}

export interface BusinessProfile {
  industry: Industry;
  contactName: string;
  /** Their job there, e.g. "Facility manager". */
  contactRole: string;
  /** '' when not given. */
  gstin: string;
  answers: Answers;
}

export interface BusinessProfileRecord extends BusinessProfile {
  customerId: string;
}

// ---- Property ----

export type RoomState = 'clean' | 'in-progress' | 'due';

export interface Room {
  id: string;
  /** "101", "Kitchen 2", "Lobby". */
  name: string;
  /** "Guest room". */
  kind: string;
  state: RoomState;
}

export interface Floor {
  id: string;
  /** "Ground floor", "Floor 3", "Outside". */
  name: string;
  rooms: Room[];
}

export interface Building {
  /** The customer's site it is at. */
  id: string;
  name: string;
  address: string;
  floors: Floor[];
}

/** A room added in this session. */
export interface AddedRoom {
  id: string;
  buildingId: string;
  floorId: string;
  name: string;
  kind: string;
}

// ---- Cleaning tasks ----

export type TaskFrequency = 'once' | 'daily' | 'weekly' | 'monthly';
/** As stored. Overdue is worked out: not completed and past its time. */
export type TaskProgress = 'pending' | 'in-progress' | 'completed';
export type TaskStatus = TaskProgress | 'overdue';
/** What the checker said about a completed task. waiting: nobody has checked it yet. */
export type TaskReview = 'waiting' | 'approved';

export interface CleaningTask {
  /** "T-002-04". */
  id: string;
  title: string;
  /** Which building and floor or area: "Tower A, Floor 2". */
  place: string;
  frequency: TaskFrequency;
  /** ISO date and HH:MM it has to be done by. */
  date: string;
  due: string;
  progress: TaskProgress;
  /** HH:MM it was finished; null until then. */
  doneAt: string | null;
  /** Whoever does it (TeamPerson id); null: nobody yet. */
  assigneeId: string | null;
  /** The pair of pictures taken before and after; null: none yet. */
  scene: WorkScene | null;
  /** Set once it is completed. */
  review: TaskReview | null;
  /** Why it was sent back, while it is being done again. */
  sentBack: string | null;
}

export type TaskTab = 'all' | TaskStatus | 'to-check';

// ---- Team ----

/** Someone who cleans at this customer. */
export interface TeamPerson {
  id: string;
  name: string;
  role: string;
  /** clento: sent by Clento. customer: the customer's own. */
  employer: 'clento' | 'customer';
  /** HH:MM. */
  shiftStart: string;
  shiftEnd: string;
  /** HH:MM they came in today; null: not in. */
  checkedIn: string | null;
  /** Mon to today. */
  week: AttendanceDay[];
  /** Percent of working days present, last 30 days. */
  attendance: number;
  /** Tasks finished in the last 30 days, and how many of them on time and sent back. */
  done: number;
  onTime: number;
  redone: number;
  /** Out of 5. */
  rating: number;
  /** Their page in the dashboard, when they have one. */
  href: string | null;
}

/** One shift of someone at this customer. Its place is the site: "Tower A". */
export interface TeamShift extends StaffShift {
  personId: string;
  personName: string;
  /** Their page in the dashboard, when they have one. */
  personHref: string | null;
}

// ---- Materials ----

/** A product kept at the customer, counted in their app. */
export interface MaterialLine {
  productId: string;
  name: string;
  unit: string;
  /** Rupees. */
  price: number;
  inHand: number;
  /** Used in the last 30 days. */
  used: number;
}

// ---- Reports ----

/** One day's work at the customer. */
export interface ReportDay {
  date: string;
  planned: number;
  done: number;
  onTime: number;
  /** People in, of those who should have been. */
  present: number;
  rostered: number;
}

export type ReportPeriod = 'daily' | 'weekly' | 'monthly';

// ---- Suggestions ----

/** A product as the suggestions need it. */
export interface SuggestProduct {
  id: string;
  name: string;
  unit: string;
  category: string;
  image: string;
  /** Rupees per unit. */
  price: number;
}

/** have: their site has it already. more: they have it, with fewer people than suggested. */
export type SuggestionState = 'new' | 'more' | 'have';

export interface ServiceSuggestion {
  service: ServiceId;
  label: string;
  /** Crew size. */
  staff: number;
  /** "Every day", "Once a month". */
  often: string;
  /** Rupees a month at the contract rate. */
  monthly: number;
  why: string;
  /** People they have on it now. */
  now: number;
  state: SuggestionState;
}

export interface ProductSuggestion {
  product: SuggestProduct;
  /** Units a month. */
  quantity: number;
  /** Units they ordered in the last 30 days. */
  bought: number;
  why: string;
  state: SuggestionState;
}

// ---- The customer page ----

/** What the customer app holds for one customer. */
export interface CustomerOperations {
  tasks: CleaningTask[];
  team: TeamPerson[];
  /** The last two weeks up to tomorrow, newest first. */
  shifts: TeamShift[];
  materials: MaterialLine[];
  /** The last 30 days before today, oldest first. Today is worked out from the tasks. */
  days: ReportDay[];
}

export interface CustomerPageData {
  customer: CustomerDetail;
  email: string | null;
  phone: string | null;
  address: string | null;
  /** ISO date. */
  joinedOn: string;
  profile: BusinessProfile;
  operations: CustomerOperations;
  contracts: ContractRow[];
  tickets: Complaint[];
  /** Units ordered in the last 30 days, by product id. */
  bought: Record<string, number>;
}

/** What this session changed about one customer (the customer page). */
export interface CustomerAppChange {
  profile?: BusinessProfile;
  /** Tasks added here, and stored ones after a change here, by id. */
  tasks: Record<string, CleaningTask>;
  rooms: AddedRoom[];
  /** When they were last reminded to restock here, e.g. "Today, 2:10 pm". */
  remindedAt?: string;
}
