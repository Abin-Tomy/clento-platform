/*
 * Small parsers for form text. Pure functions, safe on the server and the client. Each returns
 * null when the text is not acceptable, so callers decide the message.
 */

/** "1,250.50" or "620" -> 1250.5. Empty or not a number: null. */
export function parseAmount(text: string): number | null {
  const cleaned = text.replace(/,/g, '').trim();
  if (cleaned === '' || !/^\d*\.?\d+$|^\d+\.$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/** A whole number of 0 or more ("12"), else null. "1.5", "-3" and "" are null. */
export function parseCount(text: string): number | null {
  const cleaned = text.trim();
  return /^\d+$/.test(cleaned) ? Number(cleaned) : null;
}

/** Letters, digits and single dashes between them, e.g. "CLN-FLR-5L". */
export function isSku(text: string): boolean {
  return /^[A-Za-z0-9]+(-[A-Za-z0-9]+)*$/.test(text.trim());
}
