import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

/*
 * Codes and tokens are stored only as keyed hashes (HMAC-SHA256 with TOKEN_HASH_KEY). A fast
 * keyed hash is right here: tokens are 256 random bits, so they cannot be guessed, and the key
 * stops anyone with a copy of the database from trying all one million six-digit OTPs offline.
 * Each kind of token has its own purpose label, so a hash of one kind never matches another.
 */

export type TokenPurpose = 'otp' | 'refresh' | 'challenge' | 'invite' | 'reset' | 'recovery';

/** The prefix in front of each kind of token, so a pasted token says what it is. */
const PREFIX: Record<Exclude<TokenPurpose, 'otp' | 'recovery'>, string> = {
  refresh: 'rt_',
  challenge: 'ch_',
  invite: 'inv_',
  reset: 'rst_',
};

export class TokenHasher {
  constructor(private readonly key: string) {}

  hash(purpose: TokenPurpose, value: string): string {
    return createHmac('sha256', this.key).update(`${purpose}\n${value}`).digest('base64url');
  }

  /**
   * The token of an emailed link, worked out from the link's random id (email-links.ts). Only
   * someone with the key can do that. Its label differs from every purpose's, so the token never
   * equals a stored hash.
   */
  linkToken(purpose: 'invite' | 'reset', linkId: string): string {
    const token = createHmac('sha256', this.key).update(`${purpose}-link\n${linkId}`);
    return `${PREFIX[purpose]}${token.digest('base64url')}`;
  }

  /** Constant-time check of a value against a stored hash. */
  matches(purpose: TokenPurpose, value: string, storedHash: string): boolean {
    return safeEqual(this.hash(purpose, value), storedHash);
  }
}

/** A new random token of 32 bytes (256 bits), base64url, with its kind's prefix. */
export function newToken(purpose: keyof typeof PREFIX): string {
  return `${PREFIX[purpose]}${randomBytes(32).toString('base64url')}`;
}

/** A six-digit sign-in code, uniformly random (no modulo bias). */
export function newOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, '0');
}

// Recovery codes: 8 characters from an alphabet without look-alikes (no 0/O, 1/I/L), shown as
// XXXX-XXXX. 32^8 = 2^40 possibilities, and each code works once.
const RECOVERY_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function newRecoveryCode(): string {
  let code = '';
  for (let i = 0; i < 8; i++) code += RECOVERY_ALPHABET[randomInt(0, RECOVERY_ALPHABET.length)];
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

/** `7kq2 m9xd`, `7KQ2-M9XD` and `7KQ2M9XD` are the same code. */
export function normalizeRecoveryCode(input: string): string {
  const plain = input.toUpperCase().replace(/[\s-]/g, '');
  return plain.length === 8 ? `${plain.slice(0, 4)}-${plain.slice(4)}` : plain;
}

/** Compares two strings in time that depends only on their length. */
export function safeEqual(a: string, b: string): boolean {
  // Hash both first so the comparison is always of two 32-byte buffers.
  const left = createHash('sha256').update(a).digest();
  const right = createHash('sha256').update(b).digest();
  return timingSafeEqual(left, right) && a.length === b.length;
}
