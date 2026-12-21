import { Injectable, Logger } from '@nestjs/common';
import type { RequestMeta } from '../../common/http/request-meta.js';
import { AuditService } from './audit.service.js';
import { AuthErrors } from './auth.errors.js';
import { Clock } from './clock.js';
import { verifyDummyPassword, verifyPassword } from './crypto/password.js';
import { SecretBox } from './crypto/secret-box.js';
import { newRecoveryCode, newToken, normalizeRecoveryCode, TokenHasher } from './crypto/tokens.js';
import { newTotpSecret, otpauthUrl, verifyTotp } from './crypto/totp.js';
import { toApiChallenge, toApiRole } from './roles.js';
import { SessionService, type TokenPair } from './session.service.js';
import { AuthCache, CacheUnavailable, type RateRule } from './store/auth-cache.js';
import {
  type AdminChallenge,
  type AuthRepo,
  AuthStore,
  type ChallengePurpose,
  type User,
} from './store/auth.repo.js';

/*
 * Admin sign-in (docs/routes/login-and-roles.md, Admin sign-in), two steps:
 *
 * 1. Email and password -> a challenge token (5 minutes, one use, 5 attempts) and what comes next:
 *    the authenticator code, or setting the authenticator up.
 * 2. The authenticator code (or a recovery code) and the challenge token -> the token pair.
 *
 * Limits: 5 password failures in 15 minutes lock that account's sign-in for 15 minutes, and 50 an
 * hour lock an IP address (cache Redis; skipped with a warning while it is down, because the
 * authenticator is still required). Authenticator attempts are counted in PostgreSQL, so they are
 * limited even while Redis is down: 5 per challenge, and 10 in 15 minutes per person across
 * challenges, so knowing the password does not give unlimited guesses at the code.
 */

export const CHALLENGE_TTL_MS = 5 * 60_000;
export const CHALLENGE_MAX_ATTEMPTS = 5;
export const TOTP_WINDOW_MS = 15 * 60_000;
export const TOTP_MAX_ATTEMPTS_IN_WINDOW = 10;
export const RECOVERY_CODE_COUNT = 10;

export const passwordFailureRules = (email: string, ip: string): RateRule[] => [
  { key: `auth:admin:fail:account:${email}`, limit: 5, windowSeconds: 900 },
  { key: `auth:admin:fail:ip:${ip}`, limit: 50, windowSeconds: 3_600 },
];

export interface ChallengeStart {
  challengeToken: string;
  next: 'totp' | 'totp-setup';
}

export interface TotpSetup {
  secret: string;
  otpauthUrl: string;
}

@Injectable()
export class AdminSignInService {
  private readonly logger = new Logger(AdminSignInService.name);

  constructor(
    private readonly store: AuthStore,
    private readonly cache: AuthCache,
    private readonly hasher: TokenHasher,
    private readonly box: SecretBox,
    private readonly sessions: SessionService,
    private readonly audit: AuditService,
    private readonly clock: Clock,
  ) {}

  async login(
    rawEmail: string,
    password: string,
    remember: boolean,
    meta: RequestMeta,
  ): Promise<ChallengeStart> {
    const email = rawEmail.trim().toLowerCase();
    const rules = passwordFailureRules(email, meta.ip);
    const limit = await this.limits(() => this.cache.check(rules));
    if (limit && !limit.allowed) throw AuthErrors.signInLocked(limit.retryAfterSeconds);

    const repo = this.store.repo;
    const user = await repo.findActiveAdminByEmail(email);
    const credential = user ? await repo.findCredential(user.id) : null;
    const ok =
      user && credential
        ? await verifyPassword(credential.passwordHash, password)
        : await verifyDummyPassword(password);

    if (!ok || !user || !credential) {
      await this.limits(() => this.cache.consume(rules));
      this.logger.warn({ ip: meta.ip }, 'Admin sign-in: wrong email or password');
      throw AuthErrors.invalidCredentials();
    }
    // Only after the right password, so a disabled account is not revealed to a guesser.
    if (user.status !== 'active') throw AuthErrors.accountDisabled();
    await this.limits(() => this.cache.delete(rules[0]!.key));

    const purpose: ChallengePurpose = credential.totpConfirmedAt ? 'totp' : 'totpSetup';
    const challengeToken = await this.startChallenge(user.id, purpose, remember, repo);
    return { challengeToken, next: toApiChallenge(purpose) };
  }

  /** Creates a challenge and returns its token. Also used after an invite is accepted. */
  async startChallenge(
    userId: string,
    purpose: ChallengePurpose,
    remember: boolean,
    repo: AuthRepo = this.store.repo,
  ): Promise<string> {
    const token = newToken('challenge');
    await repo.createChallenge({
      userId,
      tokenHash: this.hasher.hash('challenge', token),
      purpose,
      remember,
      expiresAt: new Date(this.clock.now().getTime() + CHALLENGE_TTL_MS),
    });
    return token;
  }

  async verifyTotp(
    challengeToken: string,
    answer: { code?: string; recoveryCode?: string },
    meta: RequestMeta,
  ): Promise<TokenPair> {
    const { challenge, user } = await this.openChallenge(challengeToken, 'totp');
    await this.takeAttempt(challenge);
    const repo = this.store.repo;
    const now = this.clock.now();

    let method: 'totp' | 'recovery-code';
    if (answer.recoveryCode !== undefined) {
      method = 'recovery-code';
      const hash = this.hasher.hash('recovery', normalizeRecoveryCode(answer.recoveryCode));
      if (!(await repo.useRecoveryCode(user.id, hash, now))) throw AuthErrors.totpInvalid();
    } else {
      method = 'totp';
      const credential = await repo.findCredential(user.id);
      if (!credential?.totpSecretEnc) throw AuthErrors.challengeInvalid();
      const secret = this.box.open(credential.totpSecretEnc, user.id);
      const step = verifyTotp(secret, answer.code ?? '', now, credential.lastTotpStep);
      // advanceTotpStep refuses a step already used, also when two requests race with one code.
      if (step === null || !(await repo.advanceTotpStep(user.id, step))) {
        throw AuthErrors.totpInvalid();
      }
    }

    return this.store.transaction(async (tx) => {
      if (!(await tx.consumeChallenge(challenge.id, now))) throw AuthErrors.challengeInvalid();
      const tokens = await this.sessions.issue(
        user,
        'admin',
        { remember: challenge.remember, meta },
        tx,
      );
      await this.audit.write(
        {
          actor: { id: user.id, role: toApiRole(user.role) },
          action: 'auth.signed_in',
          entityType: 'user',
          entityId: user.id,
          changes: { method },
          requestId: meta.requestId,
        },
        tx,
      );
      return tokens;
    });
  }

  /** A new authenticator secret for a totp-setup challenge. Asking again replaces it. */
  async setupTotp(challengeToken: string): Promise<TotpSetup> {
    const { challenge, user } = await this.openChallenge(challengeToken, 'totpSetup');
    const secret = newTotpSecret();
    await this.store.repo.setChallengeSecret(challenge.id, this.box.seal(secret, user.id));
    return { secret, otpauthUrl: otpauthUrl(secret, user.email ?? user.id) };
  }

  /** Confirms the authenticator with its first code, signs in and hands out recovery codes. */
  async confirmTotp(
    challengeToken: string,
    code: string,
    meta: RequestMeta,
  ): Promise<TokenPair & { recoveryCodes: string[] }> {
    const { challenge, user } = await this.openChallenge(challengeToken, 'totpSetup');
    if (!challenge.pendingSecretEnc) throw AuthErrors.challengeInvalid();
    await this.takeAttempt(challenge);
    const now = this.clock.now();
    const secret = this.box.open(challenge.pendingSecretEnc, user.id);
    const step = verifyTotp(secret, code, now);
    if (step === null) throw AuthErrors.totpInvalid();

    const recoveryCodes = Array.from({ length: RECOVERY_CODE_COUNT }, newRecoveryCode);
    return this.store.transaction(async (tx) => {
      if (!(await tx.consumeChallenge(challenge.id, now))) throw AuthErrors.challengeInvalid();
      await tx.updateCredential(user.id, {
        totpSecretEnc: this.box.seal(secret, user.id),
        totpConfirmedAt: now,
        lastTotpStep: step,
      });
      await tx.replaceRecoveryCodes(
        user.id,
        recoveryCodes.map((c) => this.hasher.hash('recovery', c)),
      );
      const tokens = await this.sessions.issue(
        user,
        'admin',
        { remember: challenge.remember, meta },
        tx,
      );
      await this.audit.write(
        {
          actor: { id: user.id, role: toApiRole(user.role) },
          action: 'auth.two_factor_set_up',
          entityType: 'user',
          entityId: user.id,
          requestId: meta.requestId,
        },
        tx,
      );
      return { ...tokens, recoveryCodes };
    });
  }

  /** The challenge for a token, if it is unused, unexpired, of this kind, for an active admin. */
  private async openChallenge(
    token: string,
    purpose: ChallengePurpose,
  ): Promise<{ challenge: AdminChallenge; user: User }> {
    const repo = this.store.repo;
    const challenge = await repo.findChallengeByHash(this.hasher.hash('challenge', token));
    const now = this.clock.now();
    if (
      challenge === null ||
      challenge.purpose !== purpose ||
      challenge.usedAt !== null ||
      challenge.expiresAt <= now
    ) {
      throw AuthErrors.challengeInvalid();
    }
    const user = await repo.findUser(challenge.userId);
    if (!user || user.archivedAt !== null) throw AuthErrors.challengeInvalid();
    if (user.status !== 'active') throw AuthErrors.accountDisabled();
    return { challenge, user };
  }

  private async takeAttempt(challenge: AdminChallenge): Promise<void> {
    const repo = this.store.repo;
    const now = this.clock.now();
    const recent = await repo.countRecentChallengeAttempts(
      challenge.userId,
      new Date(now.getTime() - TOTP_WINDOW_MS),
    );
    if (recent >= TOTP_MAX_ATTEMPTS_IN_WINDOW) {
      this.logger.warn(
        { userId: challenge.userId },
        'Admin sign-in: too many authenticator attempts',
      );
      throw AuthErrors.signInLocked(TOTP_WINDOW_MS / 1000);
    }
    if (!(await repo.reserveChallengeAttempt(challenge.id, CHALLENGE_MAX_ATTEMPTS))) {
      // All five used: this sign-in is over, start again.
      throw AuthErrors.challengeInvalid();
    }
  }

  /** Runs a rate-limit call; while the cache Redis is down, carries on without it. */
  private async limits<T>(call: () => Promise<T>): Promise<T | undefined> {
    try {
      return await call();
    } catch (err) {
      if (!(err instanceof CacheUnavailable)) throw err;
      this.logger.warn('Cache Redis down: admin sign-in without the password attempt limit');
      return undefined;
    }
  }
}
