/**
 * The one serializer for bigint values in responses (docs/decisions/0001 and CLAUDE.md).
 *
 * Prisma returns BigInt columns (invoice and payment amounts, contract values, report totals) and
 * raw SQL SUM() and COUNT() results as JavaScript bigint, which JSON.stringify refuses. Money in
 * JSON is a whole number of paise, so a bigint becomes a plain JSON number. JavaScript numbers are
 * exact up to 2^53 - 1 (about ₹90 lakh crore in paise); a larger value is refused with an error
 * instead of being sent rounded.
 */
export function bigintToJsonNumber(value: bigint): number {
  const asNumber = Number(value);
  if (!Number.isSafeInteger(asNumber)) {
    throw new RangeError(
      `A bigint value is too large to send exactly in JSON: ${value.toString()}`,
    );
  }
  return asNumber;
}

/** JSON.stringify replacer; installed on Express as the "json replacer" setting. */
export function bigintJsonReplacer(_key: string, value: unknown): unknown {
  return typeof value === 'bigint' ? bigintToJsonNumber(value) : value;
}
