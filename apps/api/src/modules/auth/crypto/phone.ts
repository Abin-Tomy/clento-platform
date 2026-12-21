/*
 * Indian mobile numbers, stored and returned as E.164 (+919876543210). Accepted input:
 * 9876543210, 09876543210, 919876543210, +919876543210, and any of these with spaces, dashes,
 * dots or brackets (+91 98765 43210). Indian mobile numbers have 10 digits and start with 6 to 9.
 */

const INDIAN_MOBILE = /^(?:\+91|0091|91|0)?([6-9]\d{9})$/;

/** The E.164 form, or undefined when this is not an Indian mobile number. */
export function normalizeIndianMobile(input: string): string | undefined {
  const compact = input.trim().replace(/[\s\-.()]/g, '');
  const match = INDIAN_MOBILE.exec(compact);
  return match ? `+91${match[1]}` : undefined;
}

/** `+919876543210` -> `+91******3210`, for logs. */
export function maskPhone(phone: string): string {
  return phone.length > 7 ? `${phone.slice(0, 3)}******${phone.slice(-4)}` : '***';
}
