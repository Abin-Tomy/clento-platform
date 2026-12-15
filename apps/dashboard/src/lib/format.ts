/*
 * Display formatting, en-IN throughout. Pure functions of their input: no clock, no locale
 * detection, so server and client render the same text.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const INR = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const NUMBER = new Intl.NumberFormat('en-IN');
const COMPACT = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 });

/**
 * Rupees: "₹78,400" (lakh grouping). With compact, Indian units as on the analytics axis:
 * "₹6L", "₹2.5L", "₹1.2Cr", "₹45K".
 */
export function formatINR(value: number, { compact = false }: { compact?: boolean } = {}): string {
  if (!compact) return INR.format(value);
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${COMPACT.format(abs / 1e7)}Cr`;
  if (abs >= 1e5) return `${sign}₹${COMPACT.format(abs / 1e5)}L`;
  if (abs >= 1e3) return `${sign}₹${COMPACT.format(abs / 1e3)}K`;
  return `${sign}₹${COMPACT.format(abs)}`;
}

export function formatNumber(value: number): string {
  return NUMBER.format(value);
}

/**
 * A ratio as a percentage: 0.142 -> "14%", 0.02 -> "2.0%". One decimal below 10%, none above.
 * signed adds "+" to positive values.
 */
export function formatPercent(
  ratio: number,
  { signed = false }: { signed?: boolean } = {},
): string {
  const pct = ratio * 100;
  const digits = Math.abs(pct) < 10 ? 1 : 0;
  const text = `${Math.abs(pct).toFixed(digits)}%`;
  if (pct < 0) return `-${text}`;
  return signed && pct > 0 ? `+${text}` : text;
}

/**
 * ISO date (YYYY-MM-DD) or month (YYYY-MM), parsed as text so no time zone can shift it.
 * day: "26 Nov". full: "26 Nov 2026". month: "Nov". monthYear: "Nov 2026".
 */
export function formatDate(
  iso: string,
  style: 'day' | 'full' | 'month' | 'monthYear' = 'full',
): string {
  const [year, month, day] = iso.split('-');
  const name = MONTHS[Number(month) - 1];
  if (style === 'month') return name;
  if (style === 'monthYear') return `${name} ${year}`;
  if (style === 'day') return `${Number(day)} ${name}`;
  return `${Number(day)} ${name} ${year}`;
}

/** 24-hour "HH:MM" -> "10:00 am". */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, '0')} ${suffix}`;
}

const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

/** Sentence-start count word: 3 -> "Three". Falls back to digits above ten. */
export function countWord(value: number): string {
  return WORDS[value] ?? formatNumber(value);
}
