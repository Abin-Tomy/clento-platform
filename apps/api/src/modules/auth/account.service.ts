import { Injectable } from '@nestjs/common';
import type { AdminCaller, Caller } from '../../common/auth/auth.types.js';
import type { RequestMeta } from '../../common/http/request-meta.js';
import { accountFailureRule } from './admin-sign-in.service.js';
import { AuditService } from './audit.service.js';
import { AuthErrors } from './auth.errors.js';
import { Clock } from './clock.js';
import { hashPassword, passwordProblem, verifyPassword } from './crypto/password.js';
import { SessionService } from './session.service.js';
import { AuthCache, CacheUnavailable, type RateRule } from './store/auth-cache.js';
import { AuthStore, type User } from './store/auth.repo.js';

/** The signed-in person: /v1/customer/me, /v1/staff/me, /v1/admin/me and changing a password. */
@Injectable()
export class AccountService {
  constructor(
    private readonly store: AuthStore,
    private readonly cache: AuthCache,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  async user(caller: Caller): Promise<User> {
    const user = await this.store.repo.findUser(caller.id);
    // AuthGuard checked the user moments ago; gone now means archived in between.
    if (!user) throw AuthErrors.notFound('Your account');
    return user;
  }

  async updateCustomer(
    caller: Caller,
    changes: { name?: string; email?: string | null },
  ): Promise<User> {
    const data: { name?: string; email?: string | null } = {};
    if (changes.name !== undefined) data.name = changes.name.trim();
    if (changes.email !== undefined) data.email = changes.email?.trim().toLowerCase() ?? null;
    return this.store.repo.updateUser(caller.id, data);
  }

  admin(caller: AdminCaller, user: User) {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: caller.role,
      permissions: caller.permissions,
      allCities: caller.allCities,
      cityIds: caller.cityIds,
    };
  }

  /** Changes the caller's password and ends their other sessions. */
  async changePassword(
    caller: AdminCaller,
    currentPassword: string,
    newPassword: string,
    meta: RequestMeta,
  ): Promise<void> {
    const repo = this.store.repo;
    // The same count as sign-in: a signed-in session must not give unlimited password guesses.
    const { email } = await this.user(caller);
    const rule = email === null ? null : accountFailureRule(email);
    if (rule) await this.countAttempt(rule);
    const credential = await repo.findCredential(caller.id);
    if (!credential || !(await verifyPassword(credential.passwordHash, currentPassword))) {
      throw AuthErrors.invalidCredentials();
    }
    if (rule) await this.withCache(() => this.cache.delete(rule.key));
    const problem = passwordProblem(newPassword);
    if (problem) throw AuthErrors.passwordTooWeak(problem, 'newPassword');
    const passwordHash = await hashPassword(newPassword);

    await this.store.transaction(async (tx) => {
      const now = this.clock.now();
      await tx.updateCredential(caller.id, { passwordHash, passwordChangedAt: now });
      // Reset links sent earlier, and sign-ins started with the old password, end here too.
      await tx.voidResets(caller.id, now);
      await tx.voidChallenges(caller.id, now);
      await this.sessions.revokeAll(caller.id, 'password-changed', tx, caller.sessionId);
      await this.audit.write(
        {
          actor: caller,
          action: 'auth.password_changed',
          entityType: 'user',
          entityId: caller.id,
          requestId: meta.requestId,
        },
        tx,
      );
    });
  }

  /** Counts a password attempt before it is checked; SIGN_IN_LOCKED when the limit is reached. */
  private async countAttempt(rule: RateRule): Promise<void> {
    const limit = await this.withCache(() => this.cache.consume([rule]));
    if (limit && !limit.allowed) throw AuthErrors.signInLocked(limit.retryAfterSeconds);
  }

  /** Runs a rate-limit call; while the cache Redis is down, carries on without it, as sign-in does. */
  private async withCache<T>(call: () => Promise<T>): Promise<T | undefined> {
    try {
      return await call();
    } catch (err) {
      if (!(err instanceof CacheUnavailable)) throw err;
      return undefined;
    }
  }
}
