import { describe, expect, it } from 'vitest';
import { pickRequestId } from './request-id.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('pickRequestId', () => {
  it('keeps a plain incoming id', () => {
    expect(pickRequestId('support-ticket-1234')).toBe('support-ticket-1234');
  });

  it('replaces a missing, repeated, short, long or unsafe id with a new UUID', () => {
    for (const incoming of [
      undefined,
      ['a1b2c3d4e5', 'f6g7h8i9j0'],
      'short',
      'x'.repeat(129),
      'abc12345\nfake log line',
      '<script>12345',
    ]) {
      expect(pickRequestId(incoming)).toMatch(UUID);
    }
  });
});
