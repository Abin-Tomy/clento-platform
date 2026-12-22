import { HttpStatus } from '@nestjs/common';
import { ApiError } from '../../common/errors/api-error.js';

/*
 * The error codes this module adds (docs/routes/login-and-roles.md, Error codes). Messages are
 * safe to show and never say whether an account exists.
 */

const retryAfter = (seconds: number) => ({ 'Retry-After': String(Math.max(1, seconds)) });

export const AuthErrors = {
  accountDisabled: () =>
    new ApiError(
      HttpStatus.FORBIDDEN,
      'ACCOUNT_DISABLED',
      'This account is disabled. Contact the Clento office.',
    ),
  otpInvalid: () =>
    new ApiError(HttpStatus.UNAUTHORIZED, 'OTP_INVALID', 'That code is not right. Try again.'),
  otpExpired: () =>
    new ApiError(
      HttpStatus.UNAUTHORIZED,
      'OTP_EXPIRED',
      'That code has expired. Ask for a new one.',
    ),
  otpRateLimited: (seconds: number) =>
    new ApiError(
      HttpStatus.TOO_MANY_REQUESTS,
      'OTP_RATE_LIMITED',
      'Too many attempts. Wait a little, then ask for a new code.',
      undefined,
      retryAfter(seconds),
    ),
  otpUnavailable: () =>
    new ApiError(
      HttpStatus.SERVICE_UNAVAILABLE,
      'OTP_UNAVAILABLE',
      'Sign-in codes cannot be sent right now. Try again in a few minutes.',
    ),
  invalidCredentials: () =>
    new ApiError(HttpStatus.UNAUTHORIZED, 'INVALID_CREDENTIALS', 'The email or password is wrong.'),
  signInLocked: (seconds: number) =>
    new ApiError(
      HttpStatus.TOO_MANY_REQUESTS,
      'SIGN_IN_LOCKED',
      'Too many failed attempts. Try again later.',
      undefined,
      retryAfter(seconds),
    ),
  totpInvalid: () =>
    new ApiError(HttpStatus.UNAUTHORIZED, 'TOTP_INVALID', 'That code is not right. Try again.'),
  challengeInvalid: () =>
    new ApiError(
      HttpStatus.UNAUTHORIZED,
      'CHALLENGE_INVALID',
      'This sign-in has expired. Start again.',
    ),
  refreshInvalid: () =>
    new ApiError(
      HttpStatus.UNAUTHORIZED,
      'REFRESH_INVALID',
      'Your session has ended. Sign in again.',
    ),
  inviteInvalid: () =>
    new ApiError(
      HttpStatus.NOT_FOUND,
      'INVITE_INVALID',
      'This invite link is not valid. Ask for a new invite.',
    ),
  resetInvalid: () =>
    new ApiError(
      HttpStatus.NOT_FOUND,
      'RESET_INVALID',
      'This reset link is not valid. Ask for a new one.',
    ),
  resetRateLimited: (seconds: number) =>
    new ApiError(
      HttpStatus.TOO_MANY_REQUESTS,
      'RESET_RATE_LIMITED',
      'Too many reset emails. Try again later.',
      undefined,
      retryAfter(seconds),
    ),
  passwordTooWeak: (message: string, field = 'password') =>
    new ApiError(HttpStatus.BAD_REQUEST, 'PASSWORD_TOO_WEAK', message, [{ field, message }]),
  emailTaken: () =>
    new ApiError(
      HttpStatus.CONFLICT,
      'EMAIL_TAKEN',
      'A team member or a pending invite already uses this email.',
    ),
  superAdminLocked: () =>
    new ApiError(
      HttpStatus.CONFLICT,
      'SUPER_ADMIN_LOCKED',
      'The Super admin cannot be changed here.',
    ),
  ownerOnly: () =>
    new ApiError(
      HttpStatus.FORBIDDEN,
      'OWNER_ONLY',
      'Only an Owner can invite or change an Owner.',
    ),
  lastOwner: () =>
    new ApiError(HttpStatus.CONFLICT, 'LAST_OWNER', 'The team must keep at least one Owner.'),
  cannotArchiveSelf: () =>
    new ApiError(HttpStatus.CONFLICT, 'CANNOT_ARCHIVE_SELF', 'You cannot remove yourself.'),
  permissionLocked: () =>
    new ApiError(HttpStatus.CONFLICT, 'PERMISSION_LOCKED', 'Owners must keep access to Settings.'),
  cityNotFound: () =>
    new ApiError(HttpStatus.BAD_REQUEST, 'CITY_NOT_FOUND', 'One of the cities does not exist.', [
      { field: 'cityIds', message: 'One of the cities does not exist.' },
    ]),
  cityCodeTaken: () =>
    new ApiError(HttpStatus.CONFLICT, 'CITY_CODE_TAKEN', 'Another city already has this code.'),
  lastLiveCity: () =>
    new ApiError(HttpStatus.CONFLICT, 'LAST_LIVE_CITY', 'At least one city must stay live.'),
  notFound: (what = 'This') =>
    new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', `${what} was not found.`),
};
