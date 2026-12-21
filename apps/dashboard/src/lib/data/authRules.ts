/*
 * Checks the sign-in forms run before sending (docs/routes/login-and-roles.md). The API checks
 * again and has the last word (for example a commonly used password). Pure, for client forms.
 */

/** Passwords: 12 to 128 characters (route list, question 8). */
export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOTP_PATTERN = /^\d{6}$/;

export function emailError(email: string): string | undefined {
  if (!email) return 'Enter your work email.';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email, like name@company.com.';
  return undefined;
}

/** For signing in: only that it is there and could be a password. */
export function signInPasswordError(password: string): string | undefined {
  if (!password) return 'Enter your password.';
  if (password.length < PASSWORD_MIN)
    return `Passwords are at least ${PASSWORD_MIN} characters. Check it and try again.`;
  return undefined;
}

/** For choosing a new password (invite, reset). */
export function newPasswordError(password: string): string | undefined {
  if (!password) return 'Choose a password.';
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  return undefined;
}

/** A six-digit authenticator code; spaces are ignored. */
export function totpError(code: string): string | undefined {
  const digits = code.replace(/\s/g, '');
  if (!digits) return 'Enter the 6-digit code from your authenticator app.';
  if (!TOTP_PATTERN.test(digits)) return 'The code is 6 digits.';
  return undefined;
}

export function recoveryCodeError(code: string): string | undefined {
  return code.trim() ? undefined : 'Enter one of your recovery codes.';
}

/**
 * Where to go after signing in: a path on this dashboard from ?next=, never another site
 * ("//evil.com" and "/\evil.com" are other sites to a browser).
 */
export function safeNextPath(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.startsWith('/') || raw.startsWith('//')) return '/overview';
  if (raw.includes('\\') || raw.startsWith('/login')) return '/overview';
  return raw;
}
