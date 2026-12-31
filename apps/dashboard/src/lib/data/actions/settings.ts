'use server';

import type { ActionResult } from '@/types/actions';
import type {
  AssignableRole,
  City,
  CityStatus,
  RolePermissions,
  TeamAccess,
  TeamMember,
} from '@/types/team';
import { api, authed, call } from '../api/client';
import {
  API_AREAS,
  API_ROLES,
  accessToApi,
  isApiRole,
  toCity,
  toRolePermissions,
  toTeamMember,
} from '../api/map';
import { apiBaseUrl } from '../api/session';
import { inviteName } from '../teamRules';
import { failed, ok, text } from './result';

/*
 * Settings changes (docs/routes/login-and-roles.md: Team, Role permissions, Cities). With
 * CLENTO_API_URL set each goes to the API, which enforces the same rules as teamRules.ts
 * (SUPER_ADMIN_LOCKED, LAST_OWNER, PERMISSION_LOCKED) and records it in the audit log. In mock
 * mode each answers as the API would and the screen keeps the change in the browser.
 */

async function attempt<T>(run: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return ok(await run());
  } catch (error) {
    return failed(error);
  }
}

/** The API has no Inventory manager yet; Settings does not offer it there. */
const NO_SUCH_ROLE = {
  ok: false as const,
  code: 'ROLE_NOT_AVAILABLE',
  error: 'This role is not available yet.',
};

export async function inviteMember(input: {
  email: string;
  role: AssignableRole;
  access: TeamAccess;
  /** Store managers: the store they run. Not in the API yet. */
  storeId?: string;
}): Promise<ActionResult<TeamMember>> {
  const email = text(input.email).trim();
  if (!apiBaseUrl()) {
    return ok({
      id: `inv-${email.toLowerCase()}`,
      name: inviteName(email),
      email,
      role: input.role,
      access: input.access,
      ...(input.role === 'store' && input.storeId ? { storeId: input.storeId } : {}),
      invited: true,
    });
  }
  const { role } = input;
  if (!isApiRole(role)) return NO_SUCH_ROLE;
  return attempt(async () =>
    toTeamMember(
      await call(
        api().POST('/v1/admin/team/invites', {
          ...(await authed()),
          body: { email, role, ...accessToApi(text(input.access)) },
        }),
      ),
    ),
  );
}

export async function changeMemberRole(
  member: TeamMember,
  role: AssignableRole,
  storeId?: string,
): Promise<ActionResult<TeamMember>> {
  if (!apiBaseUrl()) {
    return ok({ ...member, role, storeId: role === 'store' ? storeId : undefined });
  }
  if (!isApiRole(role)) return NO_SUCH_ROLE;
  return attempt(async () =>
    toTeamMember(
      await call(
        api().PATCH('/v1/admin/team/{id}', {
          ...(await authed()),
          params: { path: { id: text(member.id) } },
          body: { role },
        }),
      ),
    ),
  );
}

/** A member is archived (sessions ended); a pending invite is cancelled. */
export async function removeMember(member: TeamMember): Promise<ActionResult> {
  if (!apiBaseUrl()) return ok(null);
  const params = { path: { id: text(member.id) } };
  return attempt(async () => {
    if (member.invited) {
      await call(api().POST('/v1/admin/team/invites/{id}/cancel', { ...(await authed()), params }));
    } else {
      await call(api().POST('/v1/admin/team/{id}/archive', { ...(await authed()), params }));
    }
    return null;
  });
}

/** Sends the invite email again, with a new link (the old one stops working). */
export async function resendInvite(id: string): Promise<ActionResult> {
  if (!apiBaseUrl()) return ok(null);
  return attempt(async () => {
    await call(
      api().POST('/v1/admin/team/invites/{id}/resend', {
        ...(await authed()),
        params: { path: { id: text(id) } },
      }),
    );
    return null;
  });
}

/** Clears their authenticator and ends their sessions: they set it up again at next sign-in. */
export async function resetTwoFactor(id: string): Promise<ActionResult> {
  if (!apiBaseUrl()) return ok(null);
  return attempt(async () => {
    await call(
      api().POST('/v1/admin/team/{id}/reset-two-factor', {
        ...(await authed()),
        params: { path: { id: text(id) } },
      }),
    );
    return null;
  });
}

/**
 * Saves the cells that differ between `opened` (the matrix the screen started from) and `matrix`.
 * The API takes the whole matrix, so they go onto the matrix as it is now: a change another admin
 * saved while this screen was open stays.
 */
export async function savePermissions(
  matrix: RolePermissions,
  opened: RolePermissions,
): Promise<ActionResult<RolePermissions>> {
  if (!apiBaseUrl()) return ok(matrix);
  return attempt(async () => {
    const current = await call(api().GET('/v1/admin/roles/permissions', await authed()));
    const { roles } = current;
    for (const role of API_ROLES) {
      for (const area of API_AREAS) {
        if (matrix[role][area] !== opened[role][area]) roles[role][area] = matrix[role][area];
      }
    }
    const res = await call(
      api().PUT('/v1/admin/roles/permissions', { ...(await authed()), body: { roles } }),
    );
    return toRolePermissions(res.roles);
  });
}

export async function addCity(input: {
  code: string;
  name: string;
  status: CityStatus;
}): Promise<ActionResult<City>> {
  const code = text(input.code).trim();
  const name = text(input.name).trim();
  const status: CityStatus = input.status === 'live' ? 'live' : 'planned';
  if (!apiBaseUrl()) return ok({ id: code, name, status });
  return attempt(async () =>
    toCity(
      await call(
        api().POST('/v1/admin/cities', { ...(await authed()), body: { code, name, status } }),
      ),
    ),
  );
}
