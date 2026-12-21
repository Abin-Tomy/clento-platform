import { describe, expect, it } from 'vitest';
import { hashPassword, passwordProblem, verifyDummyPassword, verifyPassword } from './password.js';
import { maskPhone, normalizeIndianMobile } from './phone.js';
import { SecretBox } from './secret-box.js';
import {
  newOtpCode,
  newRecoveryCode,
  newToken,
  normalizeRecoveryCode,
  safeEqual,
  TokenHasher,
} from './tokens.js';
import {
  base32Decode,
  base32Encode,
  hotp,
  newTotpSecret,
  otpauthUrl,
  totpCode,
  totpStep,
  verifyTotp,
} from './totp.js';

describe('TOTP (RFC 6238) and HOTP (RFC 4226)', () => {
  const rfcKey = Buffer.from('12345678901234567890');

  it('matches the RFC 4226 HOTP test values', () => {
    const expected = ['755224', '287082', '359152', '969429', '338314', '254676', '287922'];
    expected.forEach((value, counter) => expect(hotp(rfcKey, counter)).toBe(value));
  });

  it('matches the RFC 6238 SHA-1 test values (8 digits)', () => {
    const cases: [number, string][] = [
      [59, '94287082'],
      [1111111109, '07081804'],
      [1111111111, '14050471'],
      [1234567890, '89005924'],
      [2000000000, '69279037'],
    ];
    for (const [seconds, code] of cases) {
      expect(hotp(rfcKey, Math.floor(seconds / 30), 8)).toBe(code);
    }
  });

  it('round-trips base32', () => {
    const bytes = Buffer.from('12345678901234567890');
    expect(base32Encode(bytes)).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
    expect(base32Decode('gezd gnbv-gy3t qojq gezd gnbv gy3t qojq')).toEqual(bytes);
    expect(newTotpSecret()).toMatch(/^[A-Z2-7]{32}$/);
  });

  it('accepts the current step and one step either side, and nothing further', () => {
    const secret = newTotpSecret();
    const now = new Date('2026-12-16T10:00:15Z');
    const step = totpStep(now);
    const at = (offset: number) => new Date(now.getTime() + offset * 30_000);
    expect(verifyTotp(secret, totpCode(secret, now), now)).toBe(step);
    expect(verifyTotp(secret, totpCode(secret, at(-1)), now)).toBe(step - 1);
    expect(verifyTotp(secret, totpCode(secret, at(1)), now)).toBe(step + 1);
    expect(verifyTotp(secret, totpCode(secret, at(-2)), now)).toBeNull();
    expect(verifyTotp(secret, totpCode(secret, at(2)), now)).toBeNull();
  });

  it('refuses a code for a step already used, or earlier (replay)', () => {
    const secret = newTotpSecret();
    const now = new Date('2026-12-16T10:00:15Z');
    const code = totpCode(secret, now);
    const step = verifyTotp(secret, code, now);
    expect(step).not.toBeNull();
    expect(verifyTotp(secret, code, now, step)).toBeNull();
    expect(
      verifyTotp(secret, totpCode(secret, new Date(now.getTime() - 30_000)), now, step),
    ).toBeNull();
  });

  it('refuses anything that is not six digits', () => {
    const secret = newTotpSecret();
    expect(verifyTotp(secret, '12345', new Date())).toBeNull();
    expect(verifyTotp(secret, 'abcdef', new Date())).toBeNull();
  });

  it('builds the otpauth link for the QR code', () => {
    const url = otpauthUrl('JBSWY3DPEHPK3PXP', 'priya@clento.in');
    expect(url).toBe(
      'otpauth://totp/Clento:priya%40clento.in?secret=JBSWY3DPEHPK3PXP&issuer=Clento&algorithm=SHA1&digits=6&period=30',
    );
  });
});

describe('passwords', () => {
  it('needs 12 to 128 characters and refuses common ones', () => {
    expect(passwordProblem('short-pass')).toBe('Use at least 12 characters.');
    expect(passwordProblem('x'.repeat(129))).toBe('Use at most 128 characters.');
    expect(passwordProblem('Q1W2E3R4T5Y6')).toMatch(/too common/);
    expect(passwordProblem('correct horse battery staple')).toBeUndefined();
    // Characters, not UTF-16 units.
    expect(passwordProblem('🔑'.repeat(12))).toBeUndefined();
  });

  it('hashes with argon2id and verifies', async () => {
    const stored = await hashPassword('correct horse battery staple');
    expect(stored).toMatch(/^\$argon2id\$/);
    expect(await verifyPassword(stored, 'correct horse battery staple')).toBe(true);
    expect(await verifyPassword(stored, 'correct horse battery stapler')).toBe(false);
    expect(await verifyPassword('not-a-hash', 'anything')).toBe(false);
    expect(await verifyDummyPassword('anything')).toBe(false);
  });
});

describe('tokens', () => {
  const hasher = new TokenHasher('local-only-test-key-0123456789abcdef');

  it('hashes per purpose, with the key', () => {
    const a = hasher.hash('refresh', 'rt_abc');
    expect(a).toBe(hasher.hash('refresh', 'rt_abc'));
    expect(a).not.toBe(hasher.hash('invite', 'rt_abc'));
    expect(a).not.toBe(
      new TokenHasher('local-only-other-key-0123456789abcdef').hash('refresh', 'rt_abc'),
    );
    expect(hasher.matches('refresh', 'rt_abc', a)).toBe(true);
    expect(hasher.matches('refresh', 'rt_abd', a)).toBe(false);
  });

  it('makes random tokens and codes in the expected shape', () => {
    expect(newToken('refresh')).toMatch(/^rt_[A-Za-z0-9_-]{43}$/);
    expect(newToken('refresh')).not.toBe(newToken('refresh'));
    expect(newOtpCode()).toMatch(/^\d{6}$/);
    expect(newRecoveryCode()).toMatch(/^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);
    expect(normalizeRecoveryCode('7kq2 m9xd')).toBe('7KQ2-M9XD');
    expect(normalizeRecoveryCode('7KQ2M9XD')).toBe('7KQ2-M9XD');
  });

  it('compares safely', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'abcd')).toBe(false);
  });
});

describe('secret box', () => {
  const box = new SecretBox('local-only-test-totp-key-0123456789abcdef');

  it('seals and opens, bound to one user', () => {
    const sealed = box.seal('JBSWY3DPEHPK3PXP', 'user-1');
    expect(sealed).toMatch(/^v1\./);
    expect(sealed).not.toContain('JBSWY3DPEHPK3PXP');
    expect(box.open(sealed, 'user-1')).toBe('JBSWY3DPEHPK3PXP');
    expect(() => box.open(sealed, 'user-2')).toThrow();
    expect(() =>
      new SecretBox('local-only-another-key-0123456789abcde').open(sealed, 'user-1'),
    ).toThrow();
    const parts = sealed.split('.');
    parts[3] = Buffer.from('tampered').toString('base64url');
    expect(() => box.open(parts.join('.'), 'user-1')).toThrow();
  });
});

describe('phone numbers', () => {
  it('accepts the Indian mobile forms and stores E.164', () => {
    for (const input of [
      '9876543210',
      '09876543210',
      '919876543210',
      '+919876543210',
      '+91 98765 43210',
      '(+91) 98765-43210',
    ]) {
      expect(normalizeIndianMobile(input)).toBe('+919876543210');
    }
    // A 10-digit number that starts with 91 is a number, not a prefix.
    expect(normalizeIndianMobile('9198765432')).toBe('+919198765432');
  });

  it('refuses landlines, short numbers and other countries', () => {
    for (const input of ['5876543210', '987654321', '+14155550123', '98765432101', 'abc']) {
      expect(normalizeIndianMobile(input)).toBeUndefined();
    }
  });

  it('masks for logs', () => {
    expect(maskPhone('+919876543210')).toBe('+91******3210');
  });
});
