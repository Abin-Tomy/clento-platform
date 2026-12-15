import { HttpException, HttpStatus } from '@nestjs/common';
import { ApiError, type ErrorBody } from './api-error.js';

/** Codes for errors that Nest or Express raise themselves, by HTTP status. */
const CODE_BY_STATUS: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHENTICATED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.METHOD_NOT_ALLOWED]: 'METHOD_NOT_ALLOWED',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'PAYLOAD_TOO_LARGE',
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'UNSUPPORTED_MEDIA_TYPE',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE',
  [HttpStatus.TOO_MANY_REQUESTS]: 'RATE_LIMITED',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
};

export const INTERNAL_ERROR_MESSAGE =
  'Something went wrong on our side. Please try again, and quote the request id if you contact support.';

export interface ErrorResponse {
  status: number;
  body: ErrorBody;
  /** True when the error is ours (5xx) and must be logged with its stack. */
  isServerError: boolean;
}

/** Body-parser and other Express errors carry a status but are not HttpExceptions. */
function expressStatus(exception: unknown): number | undefined {
  if (typeof exception !== 'object' || exception === null) return undefined;
  const { status, statusCode, expose } = exception as {
    status?: unknown;
    statusCode?: unknown;
    expose?: unknown;
  };
  const value = typeof status === 'number' ? status : statusCode;
  // `expose` is set by http-errors (used by body-parser) on errors that are safe to show.
  if (typeof value === 'number' && value >= 400 && value < 500 && expose === true) return value;
  return undefined;
}

/** An error raised by Express or body-parser: a SyntaxError or URIError, or an http-errors instance. */
function fromExpress(cause: unknown): boolean {
  if (cause instanceof SyntaxError || cause instanceof URIError) return true;
  return expressStatus(cause) !== undefined;
}

function messageOf(exception: HttpException): string {
  const response = exception.getResponse();
  if (typeof response === 'string') return response;
  const message = (response as { message?: unknown }).message;
  if (typeof message === 'string') return message;
  if (Array.isArray(message) && message.every((m) => typeof m === 'string')) {
    return message.join('; ');
  }
  return exception.message;
}

const EXPRESS_MESSAGES: Partial<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'The request body is not valid JSON.',
  [HttpStatus.PAYLOAD_TOO_LARGE]: 'The request body is too large.',
  [HttpStatus.UNSUPPORTED_MEDIA_TYPE]: 'This content type is not supported.',
};

/**
 * Turns anything thrown while handling a request into the shared error shape
 * (docs/decisions/0004, rule 11). Server errors never reveal their message.
 */
export function toErrorResponse(exception: unknown, requestId: string): ErrorResponse {
  const build = (
    status: number,
    code: string,
    message: string,
    fields?: ErrorBody['error']['fields'],
  ) => ({
    status,
    isServerError: status >= 500,
    body: {
      error: { code, message, requestId, ...(fields && fields.length > 0 ? { fields } : {}) },
    },
  });

  const expressError = (status: number) =>
    build(
      status,
      CODE_BY_STATUS[status] ?? 'BAD_REQUEST',
      EXPRESS_MESSAGES[status] ?? 'The request could not be read.',
    );

  if (exception instanceof ApiError) {
    return build(exception.getStatus(), exception.code, exception.message, exception.fields);
  }

  if (exception instanceof HttpException) {
    const status = exception.getStatus();
    if (status >= 500)
      return build(status, CODE_BY_STATUS[status] ?? 'INTERNAL_ERROR', INTERNAL_ERROR_MESSAGE);
    // Nest wraps body-parser and other Express errors in an HttpException and keeps the
    // original as `cause`; answer those with a plain message, not the parser's text.
    if (fromExpress(exception.cause)) return expressError(status);
    return build(status, CODE_BY_STATUS[status] ?? 'BAD_REQUEST', messageOf(exception));
  }

  const status = expressStatus(exception);
  if (status !== undefined) return expressError(status);

  return build(HttpStatus.INTERNAL_SERVER_ERROR, 'INTERNAL_ERROR', INTERNAL_ERROR_MESSAGE);
}
