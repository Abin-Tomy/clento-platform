/** Where someone on duty is. offline: their phone has not sent a position for a while. */
export type LiveStatus = 'on-the-way' | 'on-site' | 'available' | 'offline';
export type LiveTab = 'all' | LiveStatus;

export interface LivePoint {
  lat: number;
  lng: number;
}

/** A trip under way, as stored (src/mocks/livePositions.ts). */
export interface LiveTripRecord {
  /** The roads taken, as an encoded polyline (5 decimals). */
  route: string;
  /** How long the whole trip takes in traffic. */
  minutes: number;
  /** The share already driven at the last position, 0 to 1. */
  done: number;
}

/** The last position a staff app sent. */
export interface LivePositionRecord {
  staffId: string;
  /** null while on a trip: the trip says where they are. */
  point: LivePoint | null;
  /** HH:MM, 24-hour. */
  seenAt: string;
  trip?: LiveTripRecord;
  /** Where they are or are going, when it is not their customer's site: a store or a warehouse. */
  placeId?: string;
}

/** A Clento store or warehouse on the map. */
export interface LivePlace extends LivePoint {
  id: string;
  name: string;
  kind: 'store' | 'warehouse';
}

export interface LiveJob {
  service: string;
  /** HH:MM. */
  start: string;
  customer: string;
  /** Opens the booking. */
  href: string;
}

/** Someone on duty, with their last position. */
export interface LivePerson {
  id: string;
  name: string;
  role: string;
  phone: string;
  status: LiveStatus;
  seenAt: string;
  point: LivePoint;
  trip: { path: LivePoint[]; minutes: number; done: number } | null;
  /** The customer, store or warehouse they are at or going to. */
  place: { id: string; name: string; address: string; href: string };
  /** The booking they are on, or going to. */
  job: LiveJob | null;
  /** Their next booking today. */
  next: LiveJob | null;
}

/** A person where they are at one moment of the trip. */
export interface PlacedPerson extends LivePerson {
  /** What is left of the trip, from here. Empty when not on one. */
  ahead: LivePoint[];
  kmLeft: number;
  minutesLeft: number;
}

export interface LiveMapData {
  people: LivePerson[];
  places: LivePlace[];
}
