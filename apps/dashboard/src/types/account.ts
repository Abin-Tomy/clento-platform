import type { City, PermissionArea } from './team';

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
  /** The cities this admin may work in (all of them for "All cities" access). */
  cities: City[];
  /** The city the session starts in: the first live one they may work in. */
  cityId: string;
  /** The areas this admin may open now; the rail hides the rest. Every area in mock mode. */
  permissions: PermissionArea[];
  /** The Super admin and Owners: may manage Owners and change role permissions. */
  managesOwners: boolean;
}
