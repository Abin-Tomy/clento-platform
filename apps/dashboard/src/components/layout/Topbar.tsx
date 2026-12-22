import { CityMenu } from '@/components/overlays/CityMenu';
import { NotificationsBell } from '@/components/overlays/NotificationsBell';
import { TopbarSearch } from '@/components/overlays/TopbarSearch';
import type { AppNotification } from '@/types/notification';
import { TopbarAvatar } from './TopbarAvatar';

/* Top-right controls: quick search, the city switcher and the notifications drawer (19). */
export function Topbar({ notifications }: { notifications: AppNotification[] }) {
  return (
    <div className="flex items-center gap-3 phone:gap-2">
      <TopbarSearch />
      <CityMenu />
      <NotificationsBell notifications={notifications} />
      <TopbarAvatar />
    </div>
  );
}
