import { applyDecorators, type HttpStatus } from '@nestjs/common';
import { ApiProperty, ApiResponse, ApiSchema } from '@nestjs/swagger';
import type { ErrorBody, FieldError } from '../errors/api-error.js';

/*
 * The shared error shape (docs/decisions/0004, rule 11) as OpenAPI schemas, so the generated
 * client knows it. The classes only describe the JSON: errors are still thrown as ApiError and
 * built by AllExceptionsFilter. `implements` keeps them in step with the interfaces.
 */

@ApiSchema({ name: 'FieldError' })
export class FieldErrorSchema implements FieldError {
  @ApiProperty({ description: 'Path of the field, for example `lines[0].quantity`.' })
  field: string;

  @ApiProperty({ description: 'What is wrong with it. Safe to show a person.' })
  message: string;
}

@ApiSchema({ name: 'ErrorDetail' })
export class ErrorDetailSchema {
  @ApiProperty({
    description: 'Stable UPPER_SNAKE_CASE value the apps can switch on.',
    example: 'VALIDATION_FAILED',
  })
  code: string;

  @ApiProperty({ description: 'Safe to show a person. Never a stack trace or SQL.' })
  message: string;

  @ApiProperty({ description: 'Equal to the X-Request-Id response header.' })
  requestId: string;

  @ApiProperty({
    type: [FieldErrorSchema],
    required: false,
    description: 'Only for validation errors.',
  })
  fields?: FieldErrorSchema[];
}

@ApiSchema({ name: 'ErrorBody' })
export class ErrorBodySchema implements ErrorBody {
  @ApiProperty({ type: ErrorDetailSchema })
  error: ErrorDetailSchema;
}

/**
 * Documents an error response of one route, with the shared error shape:
 *
 *   @ApiErrorResponse(HttpStatus.CONFLICT, 'STOCK_UNAVAILABLE: not enough stock for a line.')
 *
 * Name the codes the route can return in the description, so the apps know what to handle.
 * 500 is documented on every route already (see openapi.ts).
 */
export function ApiErrorResponse(status: HttpStatus, description: string) {
  return applyDecorators(ApiResponse({ status, description, type: ErrorBodySchema }));
}
