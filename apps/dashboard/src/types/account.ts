import type { City, PermissionArea, TeamRole } from './team';

/** The signed-in admin as the shell shows them (rail profile, topbar avatar). */
export interface CurrentUser {
  name: string;
  role: string;
  /** "CA". */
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
  role: TeamRole;
  /** The one store a Store manager runs; null for everyone else, who see them all. */
  storeId: string | null;
  /** The Super admin and the Main admins (owner): may give roles and change permissions. */
  managesOwners: boolean;
  /** Mock data: Settings can show the dashboard as another team member sees it. */
  canViewAs: boolean;
}
