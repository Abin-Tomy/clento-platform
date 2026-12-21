import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE_NAMES } from '@/lib/data/api/session';

/*
 * Where a page goes when the API says the session has ended while it renders (revoked, archived,
 * signed out elsewhere): pages cannot change cookies, so this clears them and opens the login
 * page (src/lib/data/api/client.ts, endSession).
 */
export async function GET() {
  const jar = await cookies();
  for (const name of SESSION_COOKIE_NAMES) jar.delete(name);
  redirect('/login?reason=expired');
}
