/**
 * Money helpers.
 *
 * Amounts are stored and sent as whole paise (docs/decisions/0001-database-access-layer.md).
 * Screens that show rupees convert only at the edge (the dashboard's src/lib/data), with these
 * functions. Every function refuses a value it cannot convert exactly instead of guessing.
 */

/**
 * The largest value a PostgreSQL `integer` column holds (about ₹2.14 crore in paise): the cap
 * for the `Int` amounts (prices, and the lines, tax and totals of carts, orders, quotations and
 * bookings). Invoices, credit notes, payments, refunds, contract values and totals across
 * documents are `BigInt` (docs/decisions/0004, rule 9).
 */
export const MAX_INT_PAISE = 2_147_483_647;

const RUPEES_TEXT = /^(-)?(\d+)(?:\.(\d{1,2}))?$/;

/** True when the value is a whole number of paise that JavaScript holds exactly. */
export function isPaise(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value);
}

/**
 * Rupees, as a person types them, to whole paise.
 *
 * Accepts a number or text such as `"1250.5"` or `"-40.25"`, with at most two decimal places.
 * The digits are read exactly, never multiplied as floating point (`19.99 * 100` is
 * `1998.9999999999998`). Throws a RangeError for anything else: more than two decimal places,
 * thousands separators, a non-finite number, or an amount too large to hold exactly.
 */
export function rupeesToPaise(rupees: number | string): number {
  if (typeof rupees === 'number' && !Number.isFinite(rupees)) {
    throw new RangeError(`Not a finite amount: ${rupees}`);
  }
  // A number's shortest text form is the value a person typed, e.g. 19.99 -> "19.99".
  const text = typeof rupees === 'number' ? String(rupees) : rupees.trim();
  const match = RUPEES_TEXT.exec(text);
  if (!match) {
    throw new RangeError(`Not an amount in rupees with at most two decimal places: ${text}`);
  }
  const [, minus, whole = '', fraction = ''] = match;
  const paise = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError(`Amount too large to hold exactly: ${text}`);
  }
  return minus && paise !== 0 ? -paise : paise;
}

/**
 * Whole paise, as a `number` or a `bigint` (Prisma returns `bigint` for BigInt columns and for
 * SUM() and COUNT() in raw SQL), to a JavaScript number of paise. Throws a RangeError if the
 * value is not a whole number or is too large to hold exactly. The API's JSON serializer uses it.
 */
export function toPaiseNumber(paise: number | bigint): number {
  if (typeof paise === 'bigint') {
    const limit = BigInt(Number.MAX_SAFE_INTEGER);
    if (paise > limit || paise < -limit) {
      throw new RangeError(`Amount too large to hold exactly: ${paise} paise`);
    }
    return Number(paise);
  }
  if (!Number.isSafeInteger(paise)) {
    throw new RangeError(`Not a whole number of paise: ${paise}`);
  }
  return paise;
}

/**
 * Whole paise to rupees, for showing on screen (`125050` -> `1250.5`). The result is for display
 * and for `formatINR`; do sums in paise. To send a value back, pass it through `rupeesToPaise`,
 * which reads it exactly.
 */
export function paiseToRupees(paise: number | bigint): number {
  return toPaiseNumber(paise) / 100;
}
