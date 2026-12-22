export type ComplaintStatus = 'open' | 'in-progress' | 'resolved';
export type ComplaintPriority = 'urgent' | 'high' | 'normal';
export type ComplaintCategory = 'service' | 'punctuality' | 'product' | 'billing' | 'request';

/**
 * customer: from the customer's contact. reply: from support, sent to the customer.
 * note: internal, never shown to the customer.
 */
export type ComplaintMessageKind = 'customer' | 'reply' | 'note';

export interface ComplaintMessageRecord {
  kind: ComplaintMessageKind;
  /** ISO date and 24-hour HH:MM. */
  date: string;
  time: string;
  text: string;
  /** Number of photos attached (shown as placeholder tiles). */
  photos?: number;
}

/** A support ticket as stored (mocks/complaints.ts). */
export interface ComplaintRecord {
  id: string;
  customerId: string;
  /** The job it is about, when it is about a booking: staff come from the booking. */
  bookingId?: string;
  orderId?: number;
  title: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  createdDate: string;
  createdTime: string;
  /** Support person handling it, or null while unassigned. */
  assignee: string | null;
  /** "Priya Nair, facility manager": who raised it at the customer. */
  contact: string;
  resolvedDate?: string;
  messages: ComplaintMessageRecord[];
}

export interface ComplaintMessage extends ComplaintMessageRecord {
  id: string;
  author: string;
  /** "Today, 1:30 pm". */
  when: string;
}

/** A ticket ready for the screen: names resolved, links built. */
export interface Complaint {
  id: string;
  /** "#CP-218". */
  ref: string;
  title: string;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  category: ComplaintCategory;
  customerId: string;
  customerName: string;
  contact: string;
  assignee: string | null;
  /** Created, as ISO date and HH:MM, and as "Today, 1:30 pm". */
  createdDate: string;
  createdTime: string;
  createdWhen: string;
  booking: { id: string; ref: string; href: string } | null;
  order: { id: number; ref: string; href: string } | null;
  staff: string[];
  messages: ComplaintMessage[];
}

/** What was done to a ticket in this session. */
export interface TicketChange {
  /** The status it had before this session, for the open count. */
  from: ComplaintStatus;
  status?: ComplaintStatus;
  assignee?: string;
  added: ComplaintMessage[];
}

/** A booking or order a new ticket can be about. */
export interface TicketSubject {
  id: string;
  customerId: string;
  /** "#BK-3406 · Deep cleaning, 3 Dec". */
  label: string;
  ref: string;
  href: string;
  staff: string[];
}

export interface ComplaintData {
  tickets: Complaint[];
  /** Who "Assign to me" assigns: the signed-in admin. */
  me: string;
  /** The fixed clock, for response targets and new messages. */
  now: { date: string; time: string };
}
