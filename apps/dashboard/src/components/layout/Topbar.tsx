import { CityMenu } from '@/components/overlays/CityMenu';
import { NotificationsBell } from '@/components/overlays/NotificationsBell';
import { TopbarSearch } from '@/components/overlays/TopbarSearch';
import { ViewAsPill } from '@/components/session/ViewAs';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import type { AppNotification } from '@/types/notification';
import { TopbarAvatar } from './TopbarAvatar';

/* Top-right controls: quick search, the city switcher, the theme toggle and the notifications drawer (19). */
export function Topbar({ notifications }: { notifications: AppNotification[] }) {
  return (
    <div className="flex items-center gap-3 phone:gap-2">
      <ViewAsPill className="phone:hidden" />
      <TopbarSearch />
      <CityMenu />
      <ThemeToggle />
      <NotificationsBell notifications={notifications} />
      <TopbarAvatar />
    </div>
  );
}
