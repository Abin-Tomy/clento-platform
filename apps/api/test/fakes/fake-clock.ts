import { Clock } from '../../src/modules/auth/clock.js';

/** A clock the test moves by hand. */
export class FakeClock extends Clock {
  private current: number;

  constructor(start = '2026-12-16T05:00:00.000Z') {
    super();
    this.current = Date.parse(start);
  }

  now(): Date {
    return new Date(this.current);
  }

  advance(ms: number): void {
    this.current += ms;
  }

  set(iso: string): void {
    this.current = Date.parse(iso);
  }
}
