/*
 * URL state helpers for list pages. Pure functions, safe on the server and the client.
 * Convention: a param equal to its default is left out of the URL, and changing any filter
 * drops ?page= so the user lands on page 1.
 */

import type { PageInfo } from '@/types/list';

/** A page's awaited searchParams prop. */
export type SearchParams = Record<string, string | string[] | undefined>;

/** Params to set. null, undefined or '' removes the param. */
export type ParamPatch = Record<string, string | number | null | undefined>;

/** The first value of a param (?a=1&a=2 gives '1'). */
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** The value if it is one of `allowed`, else null. Unknown values fall back to the default view. */
export function parseEnum<T extends string>(
  value: string | string[] | undefined,
  allowed: readonly T[],
): T | null {
  const v = firstParam(value);
  return v !== undefined && (allowed as readonly string[]).includes(v) ? (v as T) : null;
}

/** A positive whole page number; anything else is page 1. */
export function parsePage(value: string | string[] | undefined): number {
  const v = firstParam(value);
  if (!v || !/^\d+$/.test(v)) return 1;
  return Math.max(1, Number(v));
}

/** Trimmed search text, capped so a pasted essay cannot blow up the URL. */
export function parseQuery(value: string | string[] | undefined, max = 100): string {
  return (firstParam(value) ?? '').trim().slice(0, max);
}

export type { PageInfo };

export function paginate(total: number, requestedPage: number, pageSize: number): PageInfo {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(Math.max(1, requestedPage), pageCount);
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return { page, pageCount, pageSize, total, from, to };
}

/** Rows for one page. Pass the PageInfo from paginate so the clamp is applied. */
export function pageSlice<T>(rows: T[], info: PageInfo): T[] {
  return rows.slice((info.page - 1) * info.pageSize, info.page * info.pageSize);
}

type ParamSource = URLSearchParams | { toString(): string } | SearchParams;

function toURLSearchParams(source: ParamSource): URLSearchParams {
  if (source instanceof URLSearchParams) return new URLSearchParams(source);
  if (typeof (source as { getAll?: unknown }).getAll === 'function')
    return new URLSearchParams(source.toString());
  const out = new URLSearchParams();
  for (const [key, value] of Object.entries(source as SearchParams)) {
    if (Array.isArray(value)) value.forEach((v) => out.append(key, v));
    else if (value !== undefined) out.set(key, value);
  }
  return out;
}

/** `pathname` with the current params plus `patch`. Keeps unrelated params as they are. */
export function hrefWith(pathname: string, current: ParamSource, patch: ParamPatch): string {
  const params = toURLSearchParams(current);
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === undefined || value === '') params.delete(key);
    else params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}
