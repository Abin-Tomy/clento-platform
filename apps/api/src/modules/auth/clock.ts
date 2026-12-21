/**
 * The current time, injected so tests can move it (OTP expiry, authenticator steps, sessions).
 * The real one reads the system clock.
 */
export abstract class Clock {
  abstract now(): Date;
}

export class SystemClock extends Clock {
  now(): Date {
    return new Date();
  }
}
