'use client';

import { useState } from 'react';
import { CaretDown, MapPin, SquaresFour } from '@phosphor-icons/react/ssr';
import { Chip } from '@/components/ui/Chip';
import { Menu } from '@/components/ui/Menu';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import type { City } from '@/types/team';

/**
 * City switcher (19): live cities, planned ones disabled with a Soon chip, and All cities.
 * TODO(multi-city): the choice only changes this label. Filtering every screen by city comes
 * with the second city's data.
 */
export function CityMenu({ cities }: { cities: City[] }) {
  const live = cities.filter((c) => c.status === 'live');
  const [choice, setChoice] = useState<string>(live[0]?.id ?? 'all');
  const label = choice === 'all' ? 'All cities' : (cities.find((c) => c.id === choice)?.name ?? '');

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
            'flex h-10 items-center gap-[7px] rounded-full bg-mist pr-[13px] pl-3 text-[13px] font-semibold',
            FOCUS_RING,
          )}
        >
          <MapPin size={18} weight="duotone" aria-hidden />
          {label}
          <CaretDown size={14} weight="bold" aria-hidden />
        </button>
      )}
    />
  );
}
