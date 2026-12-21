import { HttpStatus, Injectable } from '@nestjs/common';
import type { AdminCaller, AdminRole, AssignableRole } from '../../common/auth/auth.types.js';
import { ApiError } from '../../common/errors/api-error.js';
import type { RequestMeta } from '../../common/http/request-meta.js';
import { AuditService } from './audit.service.js';
import { AuthErrors } from './auth.errors.js';
import { Clock } from './clock.js';
import { InviteService } from './invite.service.js';
import { PermissionsService } from './permissions.service.js';
import { toApiRole, toDbRole } from './roles.js';
import { SessionService } from './session.service.js';
import {
  type AuthRepo,
  AuthStore,
  type Invite,
  UniqueViolation,
  type User,
} from './store/auth.repo.js';

/** One row of the Team and roles tab: a member or a pending invite. */
export interface TeamMemberView {
  id: string;
  name: string | null;
  email: string;
  role: AdminRole;
  allCities: boolean;
  cityIds: string[];
  status: 'active' | 'invited';
  lastSignInAt: Date | null;
  invitedAt: Date | null;
}

export interface CityChoice {
  allCities?: boolean;
  cityIds?: string[];
}

function noCities(): ApiError {
  const message = 'Choose all cities or at least one city.';
  return new ApiError(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_FAILED',
    'Some fields are missing or not valid.',
    [{ field: 'cityIds', message }],
  );
}

/**
 * The Team and roles tab of Settings (docs/routes/login-and-roles.md, Team). Rules the API keeps
 * whatever the screen does: exactly one Super admin, who cannot be changed here
 * (SUPER_ADMIN_LOCKED); at least one Owner (LAST_OWNER, checked with the Owners' rows locked so
 * two changes at once cannot both pass); nobody removes themselves (CANNOT_ARCHIVE_SELF).
 */
@Injectable()
export class TeamService {
  constructor(
    private readonly store: AuthStore,
    private readonly invites: InviteService,
    private readonly permissions: PermissionsService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  async list(
    page: number,
    pageSize: number,
    status?: 'active' | 'invited',
  ): Promise<{ items: TeamMemberView[]; total: number }> {
    const repo = this.store.repo;
    const rows: TeamMemberView[] = [];
    if (status !== 'invited') {
      const members = await repo.listActiveAdmins();
      const accepted = await repo.listInvitesAcceptedBy(members.map((m) => m.id));
      const invitedAt = new Map(accepted.map((i) => [i.acceptedUserId, i.createdAt]));
      for (const member of members) {
        const cityIds = member.allCities ? [] : await repo.getCityAccess(member.id);
        rows.push(this.memberView(member, cityIds, invitedAt.get(member.id) ?? null));
      }
    }
    if (status !== 'active') {
      for (const invite of await repo.listPendingInvites()) rows.push(this.inviteView(invite));
    }
    // Super admin first, then members by name, then invites by email.
    const rank = (r: TeamMemberView) =>
      r.role === 'super-admin' ? 0 : r.status === 'active' ? 1 : 2;
    rows.sort(
      (a, b) =>
        rank(a) - rank(b) ||
        (a.name ?? '').localeCompare(b.name ?? '') ||
        a.email.localeCompare(b.email),
    );
    return { items: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length };
  }

  async invite(
    actor: AdminCaller,
    input: { email: string; role: AssignableRole } & CityChoice,
    meta: RequestMeta,
  ): Promise<TeamMemberView> {
    const email = input.email.trim().toLowerCase();
    const repo = this.store.repo;
    const cities = await this.checkCities(input, repo);
    if (
      (await repo.findActiveAdminByEmail(email)) ||
      (await repo.findPendingInviteByEmail(email))
    ) {
      throw AuthErrors.emailTaken();
    }
    const link = this.invites.newLink();
    const invite = await this.store.transaction(async (tx) => {
      let created: Invite;
      try {
        created = await tx.createInvite({
          email,
          role: toDbRole(input.role),
          allCities: cities.allCities,
          cityIds: cities.cityIds,
          tokenHash: link.tokenHash,
          invitedById: actor.id,
          expiresAt: link.expiresAt,
        });
      } catch (err) {
        if (err instanceof UniqueViolation) throw AuthErrors.emailTaken();
        throw err;
      }
      await this.audit.write(
        {
          actor,
          action: 'team.invited',
          entityType: 'invite',
          entityId: created.id,
          changes: { email, role: input.role, ...cities },
          requestId: meta.requestId,
        },
        tx,
      );
      return created;
    });
    const inviter = await repo.findUser(actor.id);
    await this.invites.sendEmail(email, link.url, inviter?.name ?? null);
    return this.inviteView(invite);
  }

  async resendInvite(actor: AdminCaller, id: string, meta: RequestMeta): Promise<void> {
    const repo = this.store.repo;
    const invite = await repo.findInvite(id);
    if (!invite || invite.acceptedAt !== null || invite.cancelledAt !== null) {
      throw AuthErrors.notFound('This invite');
    }
    const link = this.invites.newLink();
    await this.store.transaction(async (tx) => {
      await tx.updateInvite(id, { tokenHash: link.tokenHash, expiresAt: link.expiresAt });
      await this.audit.write(
        {
          actor,
          action: 'team.invite_resent',
          entityType: 'invite',
          entityId: id,
          requestId: meta.requestId,
        },
        tx,
      );
    });
    const inviter = await repo.findUser(actor.id);
    await this.invites.sendEmail(invite.email, link.url, inviter?.name ?? null);
  }

  async cancelInvite(actor: AdminCaller, id: string, meta: RequestMeta): Promise<void> {
    await this.store.transaction(async (tx) => {
      if (!(await tx.cancelInvite(id, this.clock.now()))) throw AuthErrors.notFound('This invite');
      await this.audit.write(
        {
          actor,
          action: 'team.invite_cancelled',
          entityType: 'invite',
          entityId: id,
          requestId: meta.requestId,
        },
        tx,
      );
    });
  }

  /** Changes a member's or a pending invite's role or city access. Applies on their next request. */
  async update(
    actor: AdminCaller,
    id: string,
    input: { role?: AssignableRole } & CityChoice,
    meta: RequestMeta,
  ): Promise<TeamMemberView> {
    const repo = this.store.repo;
    const member = await repo.findUser(id);
    if (
      member &&
      member.archivedAt === null &&
      member.role !== 'customer' &&
      member.role !== 'staff'
    ) {
      return this.updateMember(actor, member, input, meta);
    }
    const invite = await repo.findInvite(id);
    if (!invite || invite.acceptedAt !== null || invite.cancelledAt !== null) {
      throw AuthErrors.notFound('This team member');
    }
    const cities =
      input.allCities === undefined && input.cityIds === undefined
        ? { allCities: invite.allCities, cityIds: invite.cityIds }
        : await this.checkCities(
            { allCities: input.allCities ?? false, cityIds: input.cityIds ?? [] },
            repo,
          );
    const updated = await this.store.transaction(async (tx) => {
      const next = await tx.updateInvite(id, {
        ...(input.role ? { role: toDbRole(input.role) } : {}),
        ...cities,
      });
      await this.audit.write(
        {
          actor,
          action: 'team.invite_changed',
          entityType: 'invite',
          entityId: id,
          changes: this.diff(
            { role: toApiRole(invite.role), allCities: invite.allCities, cityIds: invite.cityIds },
            { role: toApiRole(next.role), allCities: next.allCities, cityIds: next.cityIds },
          ),
          requestId: meta.requestId,
        },
        tx,
      );
      return next;
    });
    return this.inviteView(updated);
  }

  async archive(actor: AdminCaller, id: string, meta: RequestMeta): Promise<void> {
    const member = await this.activeMember(id);
    if (member.id === actor.id) throw AuthErrors.cannotArchiveSelf();
    if (member.role === 'superAdmin') throw AuthErrors.superAdminLocked();
    await this.store.transaction(async (tx) => {
      if (member.role === 'owner') await this.keepAnOwner(tx, member.id);
      await tx.updateUser(member.id, { archivedAt: this.clock.now() });
      await this.sessions.revokeAll(member.id, 'archived', tx);
      await this.audit.write(
        {
          actor,
          action: 'team.archived',
          entityType: 'user',
          entityId: member.id,
          requestId: meta.requestId,
        },
        tx,
      );
    });
    await this.permissions.forgetCityAccess(member.id);
  }

  async resetTwoFactor(actor: AdminCaller, id: string, meta: RequestMeta): Promise<void> {
    const member = await this.activeMember(id);
    if (member.role === 'superAdmin') throw AuthErrors.superAdminLocked();
    await this.store.transaction(async (tx) => {
      if (await tx.findCredential(member.id)) {
        await tx.updateCredential(member.id, {
          totpSecretEnc: null,
          totpConfirmedAt: null,
          lastTotpStep: null,
        });
      }
      await tx.deleteRecoveryCodes(member.id);
      await this.sessions.revokeAll(member.id, 'two-factor-reset', tx);
      await this.audit.write(
        {
          actor,
          action: 'team.two_factor_reset',
          entityType: 'user',
          entityId: member.id,
          requestId: meta.requestId,
        },
        tx,
      );
    });
  }

  private async updateMember(
    actor: AdminCaller,
    member: User,
    input: { role?: AssignableRole } & CityChoice,
    meta: RequestMeta,
  ): Promise<TeamMemberView> {
    if (member.role === 'superAdmin') throw AuthErrors.superAdminLocked();
    const repo = this.store.repo;
    const before = {
      role: toApiRole(member.role),
      allCities: member.allCities,
      cityIds: member.allCities ? [] : await repo.getCityAccess(member.id),
    };
    const citiesChanged = input.allCities !== undefined || input.cityIds !== undefined;
    const cities = citiesChanged
      ? await this.checkCities(
          { allCities: input.allCities ?? false, cityIds: input.cityIds ?? [] },
          repo,
        )
      : { allCities: before.allCities, cityIds: before.cityIds };
    const role = input.role ?? (before.role as AssignableRole);

    const updated = await this.store.transaction(async (tx) => {
      if (member.role === 'owner' && role !== 'owner') await this.keepAnOwner(tx, member.id);
      const next = await tx.updateUser(member.id, {
        role: toDbRole(role),
        allCities: cities.allCities,
      });
      if (citiesChanged) await tx.setCityAccess(member.id, cities.allCities ? [] : cities.cityIds);
      await this.audit.write(
        {
          actor,
          action: 'team.member_changed',
          entityType: 'user',
          entityId: member.id,
          changes: this.diff(before, { role, ...cities }),
          requestId: meta.requestId,
        },
        tx,
      );
      return next;
    });
    await this.permissions.forgetCityAccess(member.id);
    const accepted = await repo.listInvitesAcceptedBy([member.id]);
    return this.memberView(
      updated,
      cities.allCities ? [] : cities.cityIds,
      accepted[0]?.createdAt ?? null,
    );
  }

  /** Inside a transaction: refuses when `leavingId` is the last Owner, with the Owners locked. */
  private async keepAnOwner(tx: AuthRepo, leavingId: string): Promise<void> {
    const owners = await tx.lockActiveOwnerIds();
    if (owners.filter((id) => id !== leavingId).length === 0) throw AuthErrors.lastOwner();
  }

  private async activeMember(id: string): Promise<User> {
    const user = await this.store.repo.findUser(id);
    if (!user || user.archivedAt !== null || user.role === 'customer' || user.role === 'staff') {
      throw AuthErrors.notFound('This team member');
    }
    return user;
  }

  private async checkCities(
    input: CityChoice,
    repo: AuthRepo,
  ): Promise<{ allCities: boolean; cityIds: string[] }> {
    if (input.allCities) return { allCities: true, cityIds: [] };
    const cityIds = [...new Set(input.cityIds ?? [])].sort();
    if (cityIds.length === 0) throw noCities();
    const found = await repo.findCitiesByIds(cityIds);
    if (found.length !== cityIds.length) throw AuthErrors.cityNotFound();
    return { allCities: false, cityIds };
  }

  private diff(before: Record<string, unknown>, after: Record<string, unknown>) {
    const changes: Record<string, [unknown, unknown]> = {};
    for (const key of Object.keys(after)) {
      if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) {
        changes[key] = [before[key], after[key]];
      }
    }
    return changes;
  }

  private memberView(user: User, cityIds: string[], invitedAt: Date | null): TeamMemberView {
    return {
      id: user.id,
      name: user.name,
      email: user.email ?? '',
      role: toApiRole(user.role) as AdminRole,
      allCities: user.allCities || user.role === 'superAdmin',
      cityIds: user.allCities || user.role === 'superAdmin' ? [] : cityIds,
      status: 'active',
      lastSignInAt: user.lastSignInAt,
      invitedAt,
    };
  }

  private inviteView(invite: Invite): TeamMemberView {
    return {
      id: invite.id,
      name: null,
      email: invite.email,
      role: toApiRole(invite.role) as AdminRole,
      allCities: invite.allCities,
      cityIds: invite.allCities ? [] : invite.cityIds,
      status: 'invited',
      lastSignInAt: null,
      invitedAt: invite.createdAt,
    };
  }
}
