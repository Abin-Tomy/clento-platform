import { Inject, Injectable, Logger } from '@nestjs/common';
import type { Group } from '../../common/auth/auth.types.js';
import { APP_CONFIG } from '../../common/config/config.module.js';
import type { AppConfig } from '../../common/config/config.js';
import type { RequestMeta } from '../../common/http/request-meta.js';
import { AuthErrors } from './auth.errors.js';
import { Clock } from './clock.js';
import { newToken, TokenHasher } from './crypto/tokens.js';
import { toApiRole, toDbGroup } from './roles.js';
import { type AuthRepo, AuthStore, type User } from './store/auth.repo.js';
import { TokenService } from './token.service.js';

/** The body every sign-in and refresh route returns. */
export interface TokenPair {
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Sessions and the token pair (docs/routes/login-and-roles.md, Tokens and sessions).
 *
 * - App sessions (customer, staff) last APP_SESSION_DAYS from the last refresh.
 * - Admin sessions last ADMIN_SESSION_HOURS from sign-in, or ADMIN_REMEMBER_DAYS with Remember
 *   me, and refreshing does not extend them.
 * - Every refresh returns a new refresh token and retires the old one. Presenting a retired one
 *   means it was copied: the whole session is revoked.
 */
@Injectable()
export class SessionService {
  private readonly logger = new Logger(SessionService.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly store: AuthStore,
    private readonly tokens: TokenService,
    private readonly hasher: TokenHasher,
    private readonly clock: Clock,
  ) {}

  /** Starts a session for a user who has just proved who they are. */
  async issue(
    user: User,
    group: Group,
    options: { remember?: boolean; meta: RequestMeta },
    repo: AuthRepo = this.store.repo,
  ): Promise<TokenPair> {
    const now = this.clock.now();
    const remember = options.remember === true;
    const refreshToken = newToken('refresh');
    const session = await repo.createSession({
      userId: user.id,
      group: toDbGroup(group),
      refreshHash: this.hasher.hash('refresh', refreshToken),
      remember,
      expiresAt: this.sessionExpiry(group, remember, now),
      userAgent: options.meta.userAgent,
      ip: options.meta.ip,
    });
    await repo.updateUser(user.id, { lastSignInAt: now });
    const access = await this.tokens.sign(
      { sub: user.id, role: toApiRole(user.role), group, sid: session.id },
      now,
    );
    return {
      accessToken: access.token,
      accessTokenExpiresAt: access.expiresAt,
      refreshToken,
      refreshTokenExpiresAt: session.expiresAt,
    };
  }

  /** A new pair from a refresh token of this group, or REFRESH_INVALID. */
  async refresh(group: Group, refreshToken: string): Promise<TokenPair> {
    const now = this.clock.now();
    const repo = this.store.repo;
    const hash = this.hasher.hash('refresh', refreshToken);
    const session = await repo.findSessionByRefresh(hash);

    if (session === null) {
      // Not the current token. If it is the one just retired, someone is using a copy.
      const reused = await repo.findSessionByPreviousRefresh(hash);
      if (reused !== null && reused.revokedAt === null) {
        await repo.revokeSession(reused.id, 'refresh-token-reuse', now);
        this.logger.warn(
          { sessionId: reused.id, userId: reused.userId },
          'Retired refresh token presented: session revoked',
        );
      }
      throw AuthErrors.refreshInvalid();
    }

    if (
      session.group !== toDbGroup(group) ||
      session.revokedAt !== null ||
      session.expiresAt <= now
    ) {
      throw AuthErrors.refreshInvalid();
    }
    const withUser = await repo.findSessionWithUser(session.id);
    const user = withUser?.user;
    if (!user || user.status !== 'active' || user.archivedAt !== null) {
      throw AuthErrors.refreshInvalid();
    }

    const next = newToken('refresh');
    // App sessions slide; admin sessions keep their end.
    const expiresAt = group === 'admin' ? session.expiresAt : this.sessionExpiry(group, false, now);
    const won = await repo.rotateRefresh(
      session.id,
      hash,
      this.hasher.hash('refresh', next),
      expiresAt,
      now,
    );
    // Lost a race with another refresh of the same token: the other one has the new token.
    if (!won) throw AuthErrors.refreshInvalid();

    const access = await this.tokens.sign(
      { sub: user.id, role: toApiRole(user.role), group, sid: session.id },
      now,
    );
    return {
      accessToken: access.token,
      accessTokenExpiresAt: access.expiresAt,
      refreshToken: next,
      refreshTokenExpiresAt: expiresAt,
    };
  }

  revoke(sessionId: string, reason: string, repo: AuthRepo = this.store.repo): Promise<void> {
    return repo.revokeSession(sessionId, reason, this.clock.now());
  }

  /** Ends every session of a user (disabled, archived, password or 2FA reset). */
  revokeAll(
    userId: string,
    reason: string,
    repo: AuthRepo = this.store.repo,
    exceptSessionId?: string,
  ): Promise<number> {
    return repo.revokeUserSessions(userId, reason, this.clock.now(), exceptSessionId);
  }

  private sessionExpiry(group: Group, remember: boolean, now: Date): Date {
    const { auth } = this.config;
    const ms =
      group !== 'admin'
        ? auth.appSessionDays * DAY_MS
        : remember
          ? auth.adminRememberDays * DAY_MS
          : auth.adminSessionHours * HOUR_MS;
    return new Date(now.getTime() + ms);
  }
}
