export interface Customer {
  id: string;
  /** Company or site name. */
  name: string;
  /** Hyderabad locality. */
  area: string;
  /** ISO date (YYYY-MM-DD) the customer signed up. */
  joinedOn: string;
}
