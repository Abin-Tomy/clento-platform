import { setTimeout as sleep } from 'node:timers/promises';
import { Injectable, Logger } from '@nestjs/common';
import type { RequestMeta } from '../../common/http/request-meta.js';
import { OutboxService } from '../../outbox/outbox.service.js';
import { AuditService } from './audit.service.js';
import { AuthErrors } from './auth.errors.js';
import { RESET_EMAIL_REQUESTED, type ResetEmailRequested } from './auth.events.js';
import { Clock } from './clock.js';
import { hashPassword, passwordProblem } from './crypto/password.js';
import { TokenHasher } from './crypto/tokens.js';
import { EmailLinks } from './email-links.js';
import { toApiRole } from './roles.js';
import { SessionService } from './session.service.js';
import { AuthCache, CacheUnavailable } from './store/auth-cache.js';
import { AuthStore } from './store/auth.repo.js';

export const RESET_TTL_MS = 30 * 60_000;
/** Longer than looking up the person and saving the link normally take. */
const RESET_ANSWER_MS = 250;

/**
 * Admin password reset (docs/routes/login-and-roles.md, Password reset). The request always
 * answers the same, whether or not the email belongs to anyone. A reset never skips the
 * authenticator, and it ends every session of that person.
 */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    private readonly store: AuthStore,
    private readonly cache: AuthCache,
    private readonly hasher: TokenHasher,
    private readonly links: EmailLinks,
    private readonly outbox: OutboxService,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  async request(rawEmail: string): Promise<void> {
    const email = rawEmail.trim().toLowerCase();
    let limit;
    try {
      limit = await this.cache.consume([
        { key: `auth:reset:${email}`, limit: 3, windowSeconds: 3_600 },
      ]);
    } catch (err) {
      if (!(err instanceof CacheUnavailable)) throw err;
      // Without a limit the route could flood someone's inbox; send nothing until Redis is back.
      this.logger.warn('Cache Redis down: password reset email not sent');
      return;
    }
    if (!limit.allowed) throw AuthErrors.resetRateLimited(limit.retryAfterSeconds);

    // The same time for an email nobody has, so the answer does not tell them apart.
    const answer = sleep(RESET_ANSWER_MS);
    try {
      await this.requestEmail(email);
    } finally {
      await answer;
    }
  }

  /** Saves the link and the event together; the worker then sends it (ResetEmailHandler). */
  private async requestEmail(email: string): Promise<void> {
    const repo = this.store.repo;
    const user = await repo.findActiveAdminByEmail(email);
    if (!user || user.status !== 'active' || !(await repo.findCredential(user.id))) return;

    const { linkId, tokenHash } = this.links.create('reset');
    const expiresAt = new Date(this.clock.now().getTime() + RESET_TTL_MS);
    const payload: ResetEmailRequested = { userId: user.id, linkId };
    await this.store.transaction(async (tx, db) => {
      await tx.createReset(user.id, tokenHash, expiresAt);
      await this.outbox.add(db, { type: RESET_EMAIL_REQUESTED, payload });
    });
  }

  async confirm(token: string, password: string, meta: RequestMeta): Promise<void> {
    const repo = this.store.repo;
    const reset = await repo.findResetByHash(this.hasher.hash('reset', token));
    const now = this.clock.now();
    if (!reset || reset.usedAt !== null || reset.expiresAt <= now) throw AuthErrors.resetInvalid();
    const user = await repo.findUser(reset.userId);
    if (!user || user.archivedAt !== null || user.status !== 'active')
      throw AuthErrors.resetInvalid();

    const problem = passwordProblem(password);
    if (problem) throw AuthErrors.passwordTooWeak(problem);
    const passwordHash = await hashPassword(password);

    await this.store.transaction(async (tx) => {
      if (!(await tx.useReset(reset.id, now))) throw AuthErrors.resetInvalid();
      await tx.updateCredential(user.id, { passwordHash, passwordChangedAt: now });
      // Other links sent earlier, and sign-ins started with the old password, end here too.
      await tx.voidResets(user.id, now);
      await tx.voidChallenges(user.id, now);
      await this.sessions.revokeAll(user.id, 'password-reset', tx);
      await this.audit.write(
        {
          actor: { id: user.id, role: toApiRole(user.role) },
          action: 'auth.password_reset',
          entityType: 'user',
          entityId: user.id,
          requestId: meta.requestId,
        },
        tx,
      );
    });
  }
}
