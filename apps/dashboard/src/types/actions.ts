/**
 * What a server action in src/lib/data/actions answers. error is safe to show; fields holds a
 * message per form field when the server named one (for example "password").
 */
export type ActionResult<T = null> =
  | { ok: true; value: T }
  | {
      ok: false;
      code: string;
      error: string;
      fields?: Record<string, string>;
      /** How long to wait before trying again (rate limits such as SIGN_IN_LOCKED). */
      retryAfterSeconds?: number;
    };

/** After the email and password: the authenticator code, its first set-up, or (mock) done. */
export type SignInNext = 'totp' | 'totp-setup' | 'done';

/** A new authenticator: a QR code (PNG data URL) to scan and the secret for typing in. */
export interface AuthenticatorSetup {
  qrDataUrl: string;
  secret: string;
}

/** An invite as its accept page shows it. */
export interface InviteView {
  email: string;
  roleLabel: string;
  invitedBy: string | null;
  /** "24 Dec 2026". */
  expires: string;
}
