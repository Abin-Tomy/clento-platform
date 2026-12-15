import { HttpStatus, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import { ApiError, type FieldError } from './api-error.js';

/** Joins a property onto a path: `lines` + `0` -> `lines[0]`, `lines[0]` + `quantity` -> `lines[0].quantity`. */
function joinPath(parent: string, property: string): string {
  if (/^\d+$/.test(property)) return `${parent}[${property}]`;
  return parent === '' ? property : `${parent}.${property}`;
}

/** Flattens class-validator's tree into one entry per failing field, first message only. */
export function toFieldErrors(errors: ValidationError[], parent = ''): FieldError[] {
  const fields: FieldError[] = [];
  for (const error of errors) {
    const path = joinPath(parent, error.property);
    const messages = Object.values(error.constraints ?? {});
    if (messages[0] !== undefined) fields.push({ field: path, message: messages[0] });
    if (error.children && error.children.length > 0) {
      fields.push(...toFieldErrors(error.children, path));
    }
  }
  return fields;
}

export function validationError(errors: ValidationError[]): ApiError {
  return new ApiError(
    HttpStatus.BAD_REQUEST,
    'VALIDATION_FAILED',
    'Some fields are missing or not valid.',
    toFieldErrors(errors),
  );
}

/**
 * The global pipe for request bodies, queries and params. Unknown properties are refused rather
 * than silently dropped, so a typo in a field name shows up as an error.
 */
export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
    exceptionFactory: validationError,
  });
}
