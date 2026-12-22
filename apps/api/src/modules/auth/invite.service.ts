import { Injectable } from '@nestjs/common';
import type { AssignableRole } from '../../common/auth/auth.types.js';
import type { RequestMeta } from '../../common/http/request-meta.js';
import type { Prisma } from '../../generated/prisma/client.js';
import { OutboxService } from '../../outbox/outbox.service.js';
import { AdminSignInService, type ChallengeStart } from './admin-sign-in.service.js';
import { AuditService } from './audit.service.js';
import { AuthErrors } from './auth.errors.js';
import { INVITE_EMAIL_REQUESTED, type InviteEmailRequested } from './auth.events.js';
import { Clock } from './clock.js';
import { hashPassword, passwordProblem } from './crypto/password.js';
import { TokenHasher } from './crypto/tokens.js';
import { EmailLinks } from './email-links.js';
import { toApiRole } from './roles.js';
import { AuthStore, type Invite, UniqueViolation } from './store/auth.repo.js';

export const INVITE_TTL_MS = 7 * 24 * 3_600_000;

export interface InviteView {
  email: string;
  role: AssignableRole;
  invitedBy: { name: string | null };
  expiresAt: Date;
}

/**
 * Invites from the person's side (docs/routes/login-and-roles.md, Invites): open the link, set a
 * name and password, then set up the authenticator. The Owner's side (send, resend, cancel) is
 * in TeamService. An unknown, expired, used or cancelled invite all give INVITE_INVALID.
 */
@Injectable()
export class InviteService {
  constructor(
    private readonly store: AuthStore,
    private readonly hasher: TokenHasher,
    private readonly links: EmailLinks,
    private readonly outbox: OutboxService,
    private readonly signIn: AdminSignInService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  /** For a new invite, or one sent again: what to save, and the link id for requestEmail(). */
  newLink(): { linkId: string; tokenHash: string; expiresAt: Date } {
    return {
      ...this.links.create('invite'),
      expiresAt: new Date(this.clock.now().getTime() + INVITE_TTL_MS),
    };
  }

  /** In the transaction that saves the invite: the worker then sends it (InviteEmailHandler). */
  async requestEmail(db: Prisma.TransactionClient, payload: InviteEmailRequested): Promise<void> {
    await this.outbox.add(db, { type: INVITE_EMAIL_REQUESTED, payload });
  }

  async show(token: string): Promise<InviteView> {
    const invite = await this.pending(token);
    const inviter = await this.store.repo.findUser(invite.invitedById);
    return {
      email: invite.email,
      role: toApiRole(invite.role) as AssignableRole,
      invitedBy: { name: inviter?.name ?? null },
      expiresAt: invite.expiresAt,
    };
  }

  async accept(
    token: string,
    name: string,
    password: string,
    meta: RequestMeta,
  ): Promise<ChallengeStart> {
    const problem = passwordProblem(password);
    if (problem) throw AuthErrors.passwordTooWeak(problem);
    const invite = await this.pending(token);
    const passwordHash = await hashPassword(password);
    const now = this.clock.now();

    const challengeToken = await this.store.transaction(async (tx) => {
      let user;
      try {
        user = await tx.createUser({
          role: invite.role,
          email: invite.email,
          name: name.trim(),
          allCities: invite.allCities,
        });
      } catch (err) {
        // Someone with this email joined in the meantime.
        if (err instanceof UniqueViolation) throw AuthErrors.inviteInvalid();
        throw err;
      }
      if (!(await tx.acceptInvite(invite.id, user.id, now))) throw AuthErrors.inviteInvalid();
      // The invite is ours now and cannot change. An Owner may have changed or resent it since it
      // was read above: the new role and cities count, and the old link does not.
      const final = await tx.findInvite(invite.id);
      if (!final || final.tokenHash !== invite.tokenHash) throw AuthErrors.inviteInvalid();
      if (final.role !== invite.role || final.allCities !== invite.allCities) {
        await tx.updateUser(user.id, { role: final.role, allCities: final.allCities });
      }
      if (!final.allCities) await tx.setCityAccess(user.id, final.cityIds);
      await tx.createCredential(user.id, passwordHash);
      await this.audit.write(
        {
          actor: { id: user.id, role: toApiRole(final.role) },
          action: 'team.invite_accepted',
          entityType: 'user',
          entityId: user.id,
          changes: { inviteId: invite.id, role: toApiRole(final.role) },
          requestId: meta.requestId,
        },
        tx,
      );
      return this.signIn.startChallenge(user.id, 'totpSetup', false, tx);
    });
    return { challengeToken, next: 'totp-setup' };
  }

  private async pending(token: string): Promise<Invite> {
    const invite = await this.store.repo.findInviteByHash(this.hasher.hash('invite', token));
    if (
      invite === null ||
      invite.acceptedAt !== null ||
      invite.cancelledAt !== null ||
      invite.expiresAt <= this.clock.now()
    ) {
      throw AuthErrors.inviteInvalid();
    }
    return invite;
  }
}
