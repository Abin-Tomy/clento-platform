import {
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ApiError } from './api-error.js';
import { INTERNAL_ERROR_MESSAGE, toErrorResponse } from './to-error-response.js';

const id = 'req-12345678';

describe('toErrorResponse', () => {
  it('keeps the code, message and fields of an ApiError', () => {
    const err = new ApiError(
      HttpStatus.CONFLICT,
      'STOCK_UNAVAILABLE',
      'Only 4 units are available.',
      [{ field: 'lines[0].quantity', message: 'Must be 4 or fewer.' }],
    );
    expect(toErrorResponse(err, id)).toEqual({
      status: 409,
      isServerError: false,
      body: {
        error: {
          code: 'STOCK_UNAVAILABLE',
          message: 'Only 4 units are available.',
          requestId: id,
          fields: [{ field: 'lines[0].quantity', message: 'Must be 4 or fewer.' }],
        },
      },
    });
  });

  it('leaves fields out when there are none', () => {
    const { body } = toErrorResponse(
      new ApiError(HttpStatus.NOT_FOUND, 'BOOKING_NOT_FOUND', 'No such booking.'),
      id,
    );
    expect(body.error).not.toHaveProperty('fields');
  });

  it('maps Nest exceptions to a code by status', () => {
    expect(toErrorResponse(new NotFoundException('Cannot GET /nope'), id).body.error).toEqual({
      code: 'NOT_FOUND',
      message: 'Cannot GET /nope',
      requestId: id,
    });
    expect(toErrorResponse(new BadRequestException(), id).body.error.code).toBe('BAD_REQUEST');
  });

  it('never reveals the message of a server error', () => {
    for (const err of [
      new Error('relation "users" does not exist'),
      new InternalServerErrorException('db password wrong'),
      'thrown string',
      null,
    ]) {
      const response = toErrorResponse(err, id);
      expect(response.status).toBe(500);
      expect(response.isServerError).toBe(true);
      expect(response.body.error).toEqual({
        code: 'INTERNAL_ERROR',
        message: INTERNAL_ERROR_MESSAGE,
        requestId: id,
      });
    }
  });

  it('answers body-parser errors with a fixed message, not the parser text', () => {
    const parseError = Object.assign(new SyntaxError('Unexpected token } in JSON at position 9'), {
      status: 400,
      expose: true,
      type: 'entity.parse.failed',
    });
    expect(toErrorResponse(parseError, id).body.error).toEqual({
      code: 'BAD_REQUEST',
      message: 'The request body is not valid JSON.',
      requestId: id,
    });
  });

  it('refuses codes that are not UPPER_SNAKE_CASE', () => {
    expect(() => new ApiError(HttpStatus.CONFLICT, 'stockUnavailable', 'x')).toThrow(
      /UPPER_SNAKE_CASE/,
    );
  });
});
