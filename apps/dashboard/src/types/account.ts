import type { City } from './team';

/** The signed-in admin as the shell shows them (rail profile, topbar avatar). */
export interface CurrentUser {
  name: string;
  role: string;
  /** "AT". */
  initials: string;
}

/** Who is signed in and which cities they can switch between. */
export interface AccountData {
  user: CurrentUser;
  cities: City[];
  /** The city the session starts in: the first live one. */
  cityId: string;
}
