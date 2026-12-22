import { type ArgumentsHost, Catch, type ExceptionFilter, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ensureRequestId } from '../http/request-id.js';
import { hideTokens } from '../logging/logging.module.js';
import { ApiError } from './api-error.js';
import { toErrorResponse } from './to-error-response.js';

/**
 * The one place an HTTP error response is written. Registered globally in configureApp, so every
 * route group (admin, customer, staff) and every error, including unknown routes and malformed
 * JSON, answers with the shared shape and the request id.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpError');

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType() !== 'http') throw exception;

    const http = host.switchToHttp();
    const req = http.getRequest<Request>();
    const res = http.getResponse<Response>();
    const requestId = ensureRequestId(req, res);
    const { status, body, isServerError } = toErrorResponse(exception, requestId);
    // Invite tokens travel in the path: keep them out of these lines too.
    const url = hideTokens(req.originalUrl);

    if (isServerError && exception instanceof ApiError) {
      // A deliberate 5xx (for example NOT_READY): expected, so no stack trace.
      this.logger.warn(
        { code: exception.code, status, method: req.method, url },
        exception.message,
      );
    } else if (isServerError) {
      // A bug or an outage: the full error goes to the logs (and later Sentry), never to the caller.
      this.logger.error({ err: exception, status, method: req.method, url }, 'Request failed');
    } else if ((req as { log?: unknown }).log === undefined) {
      // Refused before the request logger (pino-http, which sets req.log) saw it, for example
      // malformed JSON, which fails in the body parser. Log it here so no request goes unrecorded.
      this.logger.warn(
        { requestId, code: body.error.code, status, method: req.method, url },
        'Request refused',
      );
    }

    if (res.headersSent) {
      // The response already started; the only safe thing left is to end it.
      res.end();
      return;
    }
    if (exception instanceof ApiError && exception.headers) {
      for (const [name, value] of Object.entries(exception.headers)) res.setHeader(name, value);
    }
    res.status(status).json(body);
  }
}
