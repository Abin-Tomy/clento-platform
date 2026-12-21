import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ApiError } from '../../common/errors/api-error.js';
import type { RequestMeta } from '../../common/http/request-meta.js';
import { AuthErrors } from './auth.errors.js';
import { Clock } from './clock.js';
import { maskPhone, normalizeIndianMobile } from './crypto/phone.js';
import { newOtpCode, TokenHasher } from './crypto/tokens.js';
import { SmsSender } from './senders/senders.js';
import { SessionService, type TokenPair } from './session.service.js';
import { AuthCache, CacheUnavailable, type RateRule } from './store/auth-cache.js';
import { AuthStore, UniqueViolation, type User } from './store/auth.repo.js';

/*
 * Phone OTP sign-in for the customer and staff apps (docs/routes/login-and-roles.md).
 *
 * - A code is six digits, valid 5 minutes, one use, and dies after 5 attempts.
 * - Sends are limited per phone (1 a minute, 5 an hour, 10 a day) and per IP (30 an hour).
 * - While the cache Redis is down no code is sent (OTP_UNAVAILABLE): sending without limits would
 *   let anyone run up SMS costs (question 2).
 * - Staff: a code is sent only to an active staff user's number. For any other number the route
 *   answers the same, sends nothing, and keeps a decoy code nobody knows, so verifying it fails
 *   exactly like a wrong code. Nothing tells a caller who is staff.
 */

export type OtpGroup = 'customer' | 'staff';

export const OTP_TTL_SECONDS = 300;
export const OTP_RESEND_SECONDS = 60;
export const OTP_MAX_ATTEMPTS = 5;

export const otpSendRules = (phone: string, ip: string): RateRule[] => [
  { key: `auth:otp:send:1m:${phone}`, limit: 1, windowSeconds: 60 },
  { key: `auth:otp:send:1h:${phone}`, limit: 5, windowSeconds: 3_600 },
  { key: `auth:otp:send:1d:${phone}`, limit: 10, windowSeconds: 86_400 },
  { key: `auth:otp:send-ip:1h:${ip}`, limit: 30, windowSeconds: 3_600 },
];

const codeKey = (group: OtpGroup, phone: string) => `auth:otp:code:${group}:${phone}`;
const attemptsKey = (group: OtpGroup, phone: string) => `auth:otp:attempts:${group}:${phone}`;

interface PendingCode {
  hash: string;
}

export interface OtpSent {
  resendAfterSeconds: number;
  expiresInSeconds: number;
}

export type OtpSignIn = TokenPair & { isNewUser: boolean };

function invalidPhone(): ApiError {
  const message = 'Enter a 10-digit Indian mobile number.';
  return new ApiError(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_FAILED',
    'Some fields are missing or not valid.',
    [{ field: 'phone', message }],
  );
}

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);

  constructor(
    private readonly store: AuthStore,
    private readonly cache: AuthCache,
    private readonly sms: SmsSender,
    private readonly hasher: TokenHasher,
    private readonly sessions: SessionService,
    private readonly clock: Clock,
  ) {}

  async send(group: OtpGroup, rawPhone: string, meta: RequestMeta): Promise<OtpSent> {
    const phone = normalizeIndianMobile(rawPhone);
    if (phone === undefined) throw invalidPhone();

    const limit = await this.cached(() => this.cache.consume(otpSendRules(phone, meta.ip)));
    if (!limit.allowed) throw AuthErrors.otpRateLimited(limit.retryAfterSeconds);

    const realRecipient = group === 'customer' || (await this.activeStaff(phone)) !== null;
    // A decoy for a number that gets no SMS: same storage, same checks, a code nobody knows.
    const code = newOtpCode();
    const pending: PendingCode = { hash: this.hasher.hash('otp', `${group}:${phone}:${code}`) };
    await this.cached(async () => {
      await this.cache.delete(attemptsKey(group, phone));
      await this.cache.setJson(codeKey(group, phone), pending, OTP_TTL_SECONDS);
    });

    if (group === 'customer') {
      await this.deliver(phone, code);
    } else if (realRecipient) {
      // Not awaited, so a staff number and any other number take the same time to answer.
      this.deliver(phone, code).catch((err: unknown) =>
        this.logger.error({ err, phone: maskPhone(phone) }, 'Staff sign-in code not sent'),
      );
    }
    return { resendAfterSeconds: OTP_RESEND_SECONDS, expiresInSeconds: OTP_TTL_SECONDS };
  }

  async verify(
    group: OtpGroup,
    rawPhone: string,
    code: string,
    meta: RequestMeta,
  ): Promise<OtpSignIn> {
    const phone = normalizeIndianMobile(rawPhone);
    if (phone === undefined) throw invalidPhone();

    const pending = await this.cached(() => this.cache.getJson<PendingCode>(codeKey(group, phone)));
    if (pending === undefined) throw AuthErrors.otpExpired();

    // Every attempt counts, right or wrong, so parallel guesses cannot get past five.
    const attempt = await this.cached(() =>
      this.cache.consume([
        { key: attemptsKey(group, phone), limit: OTP_MAX_ATTEMPTS, windowSeconds: OTP_TTL_SECONDS },
      ]),
    );
    if (!attempt.allowed) {
      await this.cached(() => this.cache.delete(codeKey(group, phone)));
      throw AuthErrors.otpRateLimited(attempt.retryAfterSeconds);
    }

    if (!this.hasher.matches('otp', `${group}:${phone}:${code}`, pending.hash)) {
      throw AuthErrors.otpInvalid();
    }
    // One use: of two requests with the right code, only the one that deletes it signs in.
    const won = await this.cached(() =>
      this.cache.delete(codeKey(group, phone), attemptsKey(group, phone)),
    );
    if (!won) throw AuthErrors.otpExpired();

    if (group === 'staff') {
      const staff = await this.activeStaff(phone);
      // A decoy code can never match, so this is only a staff user disabled since the send.
      if (staff === null) throw AuthErrors.otpInvalid();
      const tokens = await this.sessions.issue(staff, 'staff', { meta });
      return { ...tokens, isNewUser: false };
    }

    const { user, isNewUser } = await this.customerFor(phone);
    if (user.status !== 'active' || user.archivedAt !== null) throw AuthErrors.accountDisabled();
    const tokens = await this.sessions.issue(user, 'customer', { meta });
    return { ...tokens, isNewUser };
  }

  /** The customer with this phone, created at their first sign-in ("customers register"). */
  private async customerFor(phone: string): Promise<{ user: User; isNewUser: boolean }> {
    const repo = this.store.repo;
    const existing = await repo.findUserByPhone('customer', phone);
    if (existing) return { user: existing, isNewUser: false };
    try {
      return { user: await repo.createUser({ role: 'customer', phone }), isNewUser: true };
    } catch (err) {
      // Two first sign-ins at once: the other one created it.
      if (!(err instanceof UniqueViolation)) throw err;
      const created = await repo.findUserByPhone('customer', phone);
      if (created === null) throw err;
      return { user: created, isNewUser: false };
    }
  }

  private async activeStaff(phone: string): Promise<User | null> {
    const user = await this.store.repo.findUserByPhone('staff', phone);
    return user && user.status === 'active' && user.archivedAt === null ? user : null;
  }

  private async deliver(phone: string, code: string): Promise<void> {
    try {
      await this.sms.sendOtp(phone, code);
    } catch (err) {
      this.logger.error({ err, phone: maskPhone(phone) }, 'SMS provider refused the sign-in code');
      throw AuthErrors.otpUnavailable();
    }
  }

  /** Runs a cache call; a cache outage becomes OTP_UNAVAILABLE. */
  private async cached<T>(call: () => Promise<T>): Promise<T> {
    try {
      return await call();
    } catch (err) {
      if (err instanceof CacheUnavailable) {
        this.logger.warn('Cache Redis down: phone sign-in refused');
        throw AuthErrors.otpUnavailable();
      }
      throw err;
    }
  }
}
