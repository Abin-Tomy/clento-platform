import { CityMenu } from '@/components/overlays/CityMenu';
import { NotificationsBell } from '@/components/overlays/NotificationsBell';
import { TopbarSearch } from '@/components/overlays/TopbarSearch';
import type { AppNotification } from '@/types/notification';
import type { City } from '@/types/team';

/* Top-right controls: quick search, the city switcher and the notifications drawer (19). */
export function Topbar({
  notifications,
  cities,
}: {
  notifications: AppNotification[];
  cities: City[];
}) {
  return (
    <div className="flex items-center gap-3">
      <TopbarSearch />
      <CityMenu cities={cities} />
      <NotificationsBell notifications={notifications} />
      <span
        role="img"
        aria-label="Abin Tomy"
        className="grid size-10 place-items-center rounded-full bg-ink text-[13px] font-bold text-white"
      >
        AT
      </span>
    </div>
  );
}
