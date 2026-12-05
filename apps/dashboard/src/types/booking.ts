export type ServiceId = 'daily-housekeeping' | 'deep-cleaning' | 'washroom-care';

export interface Booking {
  id: string;
  customerId: string;
  service: ServiceId;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  /** 24-hour start time, HH:MM. */
  startTime: string;
  /** Empty while the booking still needs staff. */
  staffIds: string[];
  /** Price in rupees. */
  amount: number;
}

/** Bookings per service on one day, for days without individual records. */
export interface BookingCount {
  date: string;
  dailyHousekeeping: number;
  deepCleaning: number;
  washroomCare: number;
}
