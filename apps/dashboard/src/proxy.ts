import { NextResponse, type NextRequest } from 'next/server';
import { SIGN_IN_ENABLED } from '@/config/access';
import { refreshSession } from '@/lib/data/api/refresh';
import {
  ACCESS_COOKIE,
  DEV_RUN_COOKIE,
  KEEP_COOKIE,
  REFRESH_COOKIE,
  SESSION_COOKIE_NAMES,
  apiBaseUrl,
  devServerRun,
  sessionCookies,
} from '@/lib/data/api/session';

/*
 * Route protection and token refresh (docs/routes/login-and-roles.md, Dashboard mapping). In
 * mock mode (CLENTO_API_URL unset) every page opens as before. Otherwise:
 * - the sign-in pages always open;
 * - any other page needs the refresh cookie (gone once the browser closes, unless Remember me
 *   was ticked) and the access cookie; when the access cookie has expired, the refresh cookie gets a new
 *   pair here (the only place outside a server action that may set cookies), and the request
 *   goes on with the new access token;
 * - without either, or when the API refuses the refresh, the person goes to /login?next=<path>.
 * While sign-in is switched off (src/config/access.ts), the sign-in pages go to the dashboard.
 * The API still checks every request: this only decides where to send people.
 */

const PUBLIC_PATHS = ['/login', '/forgot-password', '/reset-password', '/accept-invite'];
const PUBLIC_PREFIXES = ['/session-ended'];

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.includes(pathname) || PUBLIC_PREFIXES.some((p) => pathname.startsWith(p));
}

function toLogin(request: NextRequest): NextResponse {
  const url = request.nextUrl.clone();
  const next = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  url.pathname = '/login';
  url.search = next === '/' ? '' : `?next=${encodeURIComponent(next)}`;
  const response = NextResponse.redirect(url);
  for (const name of SESSION_COOKIE_NAMES) {
    if (request.cookies.has(name)) response.cookies.delete(name);
  }
  return response;
}

export async function proxy(request: NextRequest) {
  if (!SIGN_IN_ENABLED && isPublic(request.nextUrl.pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = '/overview';
    url.search = '';
    return NextResponse.redirect(url);
  }
  const baseUrl = apiBaseUrl();
  if (!baseUrl || isPublic(request.nextUrl.pathname)) return NextResponse.next();
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  // No refresh cookie: never signed in, or the browser closed a session without Remember me (an
  // access cookie can outlive that by up to 15 minutes; it is not enough on its own).
  if (!refreshToken) return toLogin(request);
  // next dev only: a session from an earlier run of the dev server signs in again.
  const run = devServerRun();
  if (run && request.cookies.get(DEV_RUN_COOKIE)?.value !== run) return toLogin(request);
  if (request.cookies.has(ACCESS_COOKIE)) return NextResponse.next();

  const result = await refreshSession(baseUrl, refreshToken);
  if (result.ok) {
    const cookies = sessionCookies(result.tokens, request.cookies.has(KEEP_COOKIE));
    // The page renders with the new access token, and the browser keeps the new pair.
    for (const c of cookies) request.cookies.set(c.name, c.value);
    const response = NextResponse.next({ request: { headers: request.headers } });
    for (const c of cookies) response.cookies.set(c.name, c.value, c.options);
    return response;
  }
  // The API could not be reached: let the page render, so its error screen says so, rather than
  // signing the person out.
  if (!result.invalid) return NextResponse.next();
  return toLogin(request);
}

export const config = {
  // Every page and server action; not Next's own files or files with an extension (public/).
  matcher: ['/((?!_next/static|_next/image|favicon\\.ico|.*\\.[a-zA-Z0-9]+$).*)'],
};
