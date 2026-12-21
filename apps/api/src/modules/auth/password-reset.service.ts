import { Inject, Injectable, Logger } from '@nestjs/common';
import { APP_CONFIG } from '../../common/config/config.module.js';
import type { AppConfig } from '../../common/config/config.js';
import type { RequestMeta } from '../../common/http/request-meta.js';
import { AuditService } from './audit.service.js';
import { AuthErrors } from './auth.errors.js';
import { Clock } from './clock.js';
import { hashPassword, passwordProblem } from './crypto/password.js';
import { newToken, TokenHasher } from './crypto/tokens.js';
import { toApiRole } from './roles.js';
import { SessionService } from './session.service.js';
import { EmailSender } from './senders/senders.js';
import { AuthCache, CacheUnavailable } from './store/auth-cache.js';
import { AuthStore } from './store/auth.repo.js';

export const RESET_TTL_MS = 30 * 60_000;

/**
 * Admin password reset (docs/routes/login-and-roles.md, Password reset). The request always
 * answers the same, whether or not the email belongs to anyone. A reset never skips the
 * authenticator, and it ends every session of that person.
 */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly store: AuthStore,
    private readonly cache: AuthCache,
    private readonly hasher: TokenHasher,
    private readonly email: EmailSender,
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

    const repo = this.store.repo;
    const user = await repo.findActiveAdminByEmail(email);
    if (!user || user.status !== 'active' || !(await repo.findCredential(user.id))) return;

    const token = newToken('reset');
    await repo.createReset(
      user.id,
      this.hasher.hash('reset', token),
      new Date(this.clock.now().getTime() + RESET_TTL_MS),
    );
    const url = `${this.config.auth.dashboardUrl}/reset-password?token=${encodeURIComponent(token)}`;
    // Not awaited, so the answer takes the same time for an email nobody has.
    this.email
      .send({
        to: email,
        subject: 'Reset your Clento dashboard password',
        text: [
          'Someone asked to reset the password of your Clento dashboard account.',
          '',
          `Set a new password: ${url}`,
          '',
          'The link works once and expires in 30 minutes. You will still need your authenticator',
          'app to sign in. If you did not ask for this, ignore this email.',
        ].join('\n'),
      })
      .catch((err: unknown) => this.logger.error({ err }, 'Password reset email not sent'));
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
