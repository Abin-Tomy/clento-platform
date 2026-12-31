'use client';

import { CaretDown, MapPin, SquaresFour } from '@phosphor-icons/react/ssr';
import { Chip } from '@/components/ui/Chip';
import { Menu } from '@/components/ui/Menu';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import { useAccount } from '@/components/session/AccountProvider';

/**
 * City switcher (19): live cities, planned ones disabled with a Soon chip, and All cities.
 * The choice is the session's current city (AccountProvider): the rail pill and the Settings
 * cities list follow it. TODO(multi-city): filtering every screen by city comes with the second
 * city's data.
 */
export function CityMenu() {
  const { cities, cityId: choice, cityLabel: label, setCity: setChoice } = useAccount();

  return (
    <Menu
      label="Switch city"
      showHeading
      align="end"
      width={298}
      items={[
        ...cities.map((c) =>
          c.status === 'live'
            ? {
                id: c.id,
                label: c.name,
                icon: MapPin,
                checked: choice === c.id,
                onSelect: () => setChoice(c.id),
              }
            : {
                id: c.id,
                label: c.name,
                icon: MapPin,
                checked: false,
                disabled: true,
                disabledReason: `${c.name} is planned. It opens here once it goes live.`,
                trailing: (
                  <Chip dot size="compact">
                    Soon
                  </Chip>
                ),
              },
        ),
        {
          id: 'all',
          label: 'All cities',
          icon: SquaresFour,
          checked: choice === 'all',
          onSelect: () => setChoice('all'),
        },
      ]}
      trigger={(props) => (
        <button
          {...props}
          type="button"
          aria-label={`City: ${label}`}
          className={cn(
            'flex h-10 items-center gap-[7px] rounded-full bg-mist pr-[13px] pl-3 text-[13px] font-semibold touch:h-11',
            FOCUS_RING,
          )}
        >
          {/* The smallest phones have no room for the pin beside the other buttons. */}
          <MapPin size={18} weight="duotone" aria-hidden className="max-[359px]:hidden" />
          <span className="truncate phone:max-w-[30vw]">{label}</span>
          <CaretDown size={14} weight="bold" aria-hidden />
        </button>
      )}
    />
  );
}
