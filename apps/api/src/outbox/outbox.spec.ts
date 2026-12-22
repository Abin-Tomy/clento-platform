import { describe, expect, it } from 'vitest';
import { HANDLER_NAME, OUTBOX_EVENTS, outboxJobId } from './outbox.catalogue.js';
import { roundDelaySeconds } from './outbox.relay.js';

describe('outbox', () => {
  it('has a valid catalogue', () => {
    for (const [type, handlers] of Object.entries(OUTBOX_EVENTS)) {
      expect(type).toMatch(/^[a-z][a-z-]*\.[a-z][a-z_-]*$/);
      expect(handlers.length).toBeGreaterThan(0);
      expect(new Set(handlers).size).toBe(handlers.length);
      for (const handler of handlers) expect(handler).toMatch(HANDLER_NAME);
    }
  });

  it('makes job ids BullMQ accepts', () => {
    const id = outboxJobId('2f0c6a54-0b1e-4c1f-8f0a-3d1f5e6a7b8c', 'send-invoice');
    expect(id).toBe('2f0c6a54-0b1e-4c1f-8f0a-3d1f5e6a7b8c.send-invoice');
    expect(id).not.toContain(':');
  });

  it('waits longer after each failed round, up to an hour', () => {
    expect([1, 2, 3, 6, 20].map((n) => roundDelaySeconds(n, 60))).toEqual([
      120, 240, 480, 3600, 3600,
    ]);
  });
});
