import { Inject, Injectable, Logger } from '@nestjs/common';
import type { AssignableRole } from '../../common/auth/auth.types.js';
import { APP_CONFIG } from '../../common/config/config.module.js';
import type { AppConfig } from '../../common/config/config.js';
import type { RequestMeta } from '../../common/http/request-meta.js';
import { AdminSignInService, type ChallengeStart } from './admin-sign-in.service.js';
import { AuditService } from './audit.service.js';
import { AuthErrors } from './auth.errors.js';
import { Clock } from './clock.js';
import { hashPassword, passwordProblem } from './crypto/password.js';
import { newToken, TokenHasher } from './crypto/tokens.js';
import { toApiRole } from './roles.js';
import { EmailSender } from './senders/senders.js';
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
  private readonly logger = new Logger(InviteService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly store: AuthStore,
    private readonly hasher: TokenHasher,
    private readonly email: EmailSender,
    private readonly signIn: AdminSignInService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  /** A new token and its hash, and the link for the email. */
  newLink(): { token: string; tokenHash: string; expiresAt: Date; url: string } {
    const token = newToken('invite');
    return {
      token,
      tokenHash: this.hasher.hash('invite', token),
      expiresAt: new Date(this.clock.now().getTime() + INVITE_TTL_MS),
      url: `${this.config.auth.dashboardUrl}/accept-invite?token=${encodeURIComponent(token)}`,
    };
  }

  /** Sends the invite email. A failure is logged, not thrown: the Owner can resend. */
  async sendEmail(to: string, url: string, inviterName: string | null): Promise<void> {
    try {
      await this.email.send({
        to,
        subject: 'You are invited to the Clento dashboard',
        text: [
          `${inviterName ?? 'The Clento office'} has invited you to the Clento dashboard.`,
          '',
          `Accept the invite and set your password: ${url}`,
          '',
          'The link works once and expires in 7 days. If you did not expect it, ignore this email.',
        ].join('\n'),
      });
    } catch (err) {
      this.logger.error({ err }, 'Invite email not sent');
    }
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
      if (!invite.allCities) await tx.setCityAccess(user.id, invite.cityIds);
      await tx.createCredential(user.id, passwordHash);
      await this.audit.write(
        {
          actor: { id: user.id, role: toApiRole(invite.role) },
          action: 'team.invite_accepted',
          entityType: 'user',
          entityId: user.id,
          changes: { inviteId: invite.id, role: toApiRole(invite.role) },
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
