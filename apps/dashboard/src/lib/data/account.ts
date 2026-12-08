import 'server-only';
import { currentAdmin } from '@/mocks/admin';
import type { AccountData } from '@/types/account';
import { getCities } from './team';

/*
 * The signed-in admin and the city they start in, for the shell (rail profile, topbar avatar,
 * city switcher). TODO(auth): read them from the session once sign in exists.
 */
export async function getAccount(): Promise<AccountData> {
  const cities = await getCities();
  const live = cities.find((c) => c.status === 'live');
  if (!live) throw new Error('At least one city must be live');
  const initials = currentAdmin.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return { user: { ...currentAdmin, initials }, cities, cityId: live.id };
}
