/*
 * Discount rules shared by the server data layer and the Discounts pages. Pure functions: no
 * mock imports and no 'server-only'.
 *
 *   off        switched off by hand, whatever its dates
 *   scheduled  starts after today
 *   expired    ended before today, or used as often as its limit allows
 *   active     everything else: customers can use the code now
 */
import { formatDate } from '@/lib/format';
import { isIsoDate } from '@/lib/dates';
import type { Discount, DiscountDraft, DiscountStatus, DiscountTab } from '@/types/discount';

export const DISCOUNT_TABS: readonly DiscountTab[] = [
  'all',
  'active',
  'scheduled',
  'expired',
  'off',
];
export const DISCOUNT_TAB_LABELS: Record<DiscountTab, string> = {
  all: 'All',
  active: 'Active',
  scheduled: 'Scheduled',
  expired: 'Expired',
  off: 'Off',
};
/** Tags to start from; any other word works too. */
export const DISCOUNT_TAGS = ['Festival', 'New customer', 'Bulk order', 'Clearance', 'Loyalty'];

export const CODE_MAX = 20;
/** The code as it is stored: upper case, no spaces. */
export const cleanCode = (text: string) => text.toUpperCase().replace(/\s+/g, '');

export function discountStatus(d: Discount, today: string): DiscountStatus {
  if (!d.enabled) return 'off';
  if ((d.endsOn !== null && d.endsOn < today) || (d.usageLimit !== null && d.used >= d.usageLimit))
    return 'expired';
  return d.startsOn > today ? 'scheduled' : 'active';
}

/** Why a code cannot be used, or null. Codes are never shared, not even with an expired one. */
export function codeError(raw: string, others: Pick<Discount, 'code' | 'name'>[]): string | null {
  const code = cleanCode(raw);
  if (!code) return 'Enter a code, or generate one.';
  if (!/^[A-Z0-9-]+$/.test(code)) return 'Use letters, numbers and dashes only.';
  if (code.length < 4 || code.length > CODE_MAX) return `Use 4 to ${CODE_MAX} characters.`;
  const taken = others.find((d) => d.code === code);
  return taken ? `${taken.name} already uses this code.` : null;
}

/** A code from the name and the percentage: "Diwali deep clean" at 15% gives DIWALI15. */
export function suggestCode(name: string, percentage: number | null, taken: string[]): string {
  const word =
    name
      .toUpperCase()
      .split(/[^A-Z0-9]+/)
      .find((w) => w.length >= 3)
      ?.slice(0, 12) ?? 'CLENTO';
  const base = `${word}${percentage ?? ''}`.padEnd(4, '0');
  if (!taken.includes(base)) return base;
  let n = 2;
  while (taken.includes(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

export const discountMatches = (d: Discount, q: string) => {
  const needle = q.trim().toLowerCase();
  return !needle || [d.name, d.code, d.tag].some((t) => t.toLowerCase().includes(needle));
};

export function mergeDiscounts(base: Discount[], session: Record<string, Discount>): Discount[] {
  const number = (d: Discount) => Number(d.id.replace(/^\D+/, '')) || 0;
  return [...base.filter((d) => !session[d.id]), ...Object.values(session)].sort(
    (a, b) => number(b) - number(a),
  );
}

export const nextDiscountId = (list: Pick<Discount, 'id'>[]) =>
  `dsc-${String(Math.max(0, ...list.map((d) => Number(d.id.replace(/^\D+/, '')) || 0)) + 1).padStart(2, '0')}`;

/** "1 Dec to 31 Dec", "From 1 Dec". */
export const discountDates = (d: Pick<Discount, 'startsOn' | 'endsOn'>) =>
  d.endsOn === null
    ? `From ${formatDate(d.startsOn, 'day')}`
    : `${formatDate(d.startsOn, 'day')} to ${formatDate(d.endsOn, 'day')}`;

type DiscountField = Exclude<keyof DiscountDraft, 'oncePerCustomer' | 'category'>;

/** What is wrong with a discount form, by field. others: every other discount. */
export function discountErrors(
  d: DiscountDraft,
  others: Pick<Discount, 'code' | 'name'>[],
): Partial<Record<DiscountField, string>> {
  const e: Partial<Record<DiscountField, string>> = {};
  if (!d.name.trim()) e.name = 'Enter a name.';
  if (!d.tag.trim()) e.tag = 'Choose a tag or type one.';
  const percentage = Number(d.percentage);
  if (!/^\d{1,3}$/.test(d.percentage) || percentage < 1 || percentage > 100)
    e.percentage = 'Enter a whole number from 1 to 100.';
  const code = codeError(d.code, others);
  if (code) e.code = code;
  if (d.minimumOrder && !/^\d+$/.test(d.minimumOrder)) e.minimumOrder = 'Enter whole rupees.';
  if (d.usageLimit.trim() && !/^[1-9]\d*$/.test(d.usageLimit.trim()))
    e.usageLimit = 'Enter a whole number above 0, or leave it empty.';
  if (!isIsoDate(d.startsOn)) e.startsOn = 'Enter the first day.';
  if (d.endsOn && !isIsoDate(d.endsOn)) e.endsOn = 'Enter the last day, or leave it empty.';
  else if (d.endsOn && isIsoDate(d.startsOn) && d.endsOn < d.startsOn)
    e.endsOn = 'This is before the first day.';
  return e;
}
