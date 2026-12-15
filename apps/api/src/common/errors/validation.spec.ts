import { describe, expect, it } from 'vitest';
import type { ValidationError } from 'class-validator';
import { toFieldErrors } from './validation.js';

const error = (
  property: string,
  constraints?: Record<string, string>,
  children: ValidationError[] = [],
): ValidationError => ({
  property,
  constraints,
  children,
});

describe('toFieldErrors', () => {
  it('builds paths for nested objects and arrays, first message per field', () => {
    const errors = [
      error('customerId', {
        isUuid: 'customerId must be a UUID',
        isNotEmpty: 'customerId should not be empty',
      }),
      error('lines', undefined, [
        error('0', undefined, [error('quantity', { min: 'quantity must not be less than 1' })]),
      ]),
      error('address', undefined, [error('pincode', { matches: 'pincode must be 6 digits' })]),
    ];
    expect(toFieldErrors(errors)).toEqual([
      { field: 'customerId', message: 'customerId must be a UUID' },
      { field: 'lines[0].quantity', message: 'quantity must not be less than 1' },
      { field: 'address.pincode', message: 'pincode must be 6 digits' },
    ]);
  });
});
