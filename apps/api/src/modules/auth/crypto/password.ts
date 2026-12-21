import { type Algorithm, hash, verify } from '@node-rs/argon2';
import { COMMON_PASSWORDS } from './common-passwords.js';

/*
 * Admin passwords (docs/routes/login-and-roles.md, question 8): 12 to 128 characters, not a
 * commonly used password, no composition rules or forced changes (NIST SP 800-63B). Stored as
 * argon2id with the OWASP baseline cost (19 MiB, 2 passes, 1 lane).
 */

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

// Algorithm.Argon2id. The package declares Algorithm as a const enum, which isolatedModules
// cannot read, so the value is written out.
const ARGON2ID = 2 as Algorithm;

const OPTIONS = {
  algorithm: ARGON2ID,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const;

const COMMON = new Set(COMMON_PASSWORDS);

/** Why a new password is refused, as a message for the `password` field, or undefined. */
export function passwordProblem(password: string): string | undefined {
  // Count characters, not UTF-16 units, so an emoji is one character.
  const length = [...password].length;
  if (length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  if (COMMON.has(password.toLowerCase())) {
    return 'This password is too common. Choose one that is harder to guess.';
  }
  return undefined;
}

export function hashPassword(password: string): Promise<string> {
  return hash(password.normalize('NFC'), OPTIONS);
}

/** False for a wrong password and for a malformed hash; never throws. */
export async function verifyPassword(passwordHash: string, password: string): Promise<boolean> {
  try {
    return await verify(passwordHash, password.normalize('NFC'));
  } catch {
    return false;
  }
}

let dummyHash: Promise<string> | undefined;

/**
 * Spends the same time as checking a real password, for an email nobody has, so the response
 * time does not tell an attacker which emails exist.
 */
export async function verifyDummyPassword(password: string): Promise<false> {
  dummyHash ??= hashPassword('dummy-password-for-equal-timing');
  await verifyPassword(await dummyHash, password);
  return false;
}
