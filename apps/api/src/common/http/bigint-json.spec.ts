import { describe, expect, it } from 'vitest';
import { bigintJsonReplacer, bigintToJsonNumber } from './bigint-json.js';

describe('bigint JSON serializer', () => {
  it('sends bigint paise as plain JSON numbers', () => {
    const body = { total: 2_500_000_000n, count: 3n, nested: [{ amount: 1n }], label: 'x' };
    expect(JSON.stringify(body, bigintJsonReplacer)).toBe(
      '{"total":2500000000,"count":3,"nested":[{"amount":1}],"label":"x"}',
    );
  });

  it('keeps the largest exact value and refuses anything larger', () => {
    expect(bigintToJsonNumber(BigInt(Number.MAX_SAFE_INTEGER))).toBe(Number.MAX_SAFE_INTEGER);
    expect(() => bigintToJsonNumber(BigInt(Number.MAX_SAFE_INTEGER) + 1n)).toThrow(RangeError);
    expect(() => bigintToJsonNumber(-BigInt(Number.MAX_SAFE_INTEGER) - 1n)).toThrow(RangeError);
  });
});
