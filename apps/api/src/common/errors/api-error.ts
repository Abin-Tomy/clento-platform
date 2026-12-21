import { HttpException, HttpStatus } from '@nestjs/common';

/** One field that failed validation, for example `lines[0].quantity`. */
export interface FieldError {
  field: string;
  message: string;
}

/** The body of every error response (docs/decisions/0004, rule 11). */
export interface ErrorBody {
  error: {
    /** Stable UPPER_SNAKE_CASE value the apps can switch on. */
    code: string;
    /** Safe to show a person. Never a stack trace or SQL. */
    message: string;
    /** Equal to the X-Request-Id response header and on every log line of the request. */
    requestId: string;
    /** Only for validation errors. */
    fields?: FieldError[];
  };
}

const CODE_PATTERN = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/;

/**
 * Throw this from a controller or service for an error the caller should see:
 * `throw new ApiError(HttpStatus.CONFLICT, 'STOCK_UNAVAILABLE', 'Only 4 units are available.')`.
 * Any other exception becomes a generic 500 with its details kept in the logs.
 *
 * `headers` are added to the response, for example `{ 'Retry-After': '60' }` on a 429.
 */
export class ApiError extends HttpException {
  constructor(
    status: HttpStatus,
    readonly code: string,
    message: string,
    readonly fields?: FieldError[],
    readonly headers?: Readonly<Record<string, string>>,
  ) {
    super(message, status);
    if (!CODE_PATTERN.test(code)) {
      throw new Error(`ApiError code must be UPPER_SNAKE_CASE, got "${code}"`);
    }
    this.name = 'ApiError';
  }
}
