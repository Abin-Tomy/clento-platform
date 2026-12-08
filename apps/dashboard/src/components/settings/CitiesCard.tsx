import { MapPin } from '@phosphor-icons/react/ssr';
import { Card } from '@/components/ui/Card';
import { Chip } from '@/components/ui/Chip';
import { cn } from '@/lib/cn';
import type { City } from '@/types/team';

/**
 * Cities (18). compact: the card beside Team members. large: the Cities tab, same list with
 * taller rows and a line of context.
 */
export function CitiesCard({
  cities,
  size = 'compact',
}: {
  cities: City[];
  size?: 'compact' | 'large';
}) {
  const large = size === 'large';
  return (
    <Card as="section" aria-labelledby={`cities-title-${size}`} className="min-w-0">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 id={`cities-title-${size}`} className="text-[15px] leading-tight font-bold">
            Cities
          </h2>
          {large && (
            <p className="mt-[3px] text-[11px] text-muted">
              Where Clento runs, and the cities planned next
            </p>
          )}
        </div>
        {/* TODO(cities): the add city form. */}
        <span
          aria-disabled="true"
          className="text-xs font-semibold text-violet-ink underline underline-offset-[3px] opacity-60"
        >
          Add city
        </span>
      </div>
      <ul className={cn(large ? 'mt-[13px]' : 'mt-[18px] grid gap-4')}>
        {cities.map((c) => (
          <li
            key={c.id}
            className={cn(
              'flex items-center gap-2.5',
              large && 'h-[61px] border-b border-line-soft pl-2.5 last:border-b-0',
            )}
          >
            <MapPin size={18} weight="duotone" aria-hidden className="shrink-0" />
            <span className="min-w-0 flex-1 truncate text-[13px] font-bold">{c.name}</span>
            {c.status === 'live' ? (
              <Chip dot variant="accent">
                Live
              </Chip>
            ) : (
              <Chip dot variant="neutral">
                Planned
              </Chip>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
