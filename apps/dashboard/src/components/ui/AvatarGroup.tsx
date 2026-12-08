import { cn } from '@/lib/cn';
import { Avatar, type AvatarSize, type AvatarTone } from './Avatar';

export interface AvatarGroupItem {
  name: string;
  initials?: string;
  tone?: AvatarTone;
}

export interface AvatarGroupProps {
  people: AvatarGroupItem[];
  /** How many avatars to show before the "+N" bubble. */
  max?: number;
  size?: AvatarSize;
  className?: string;
}

const OVERLAP: Record<AvatarSize, string> = {
  24: '-ml-1',
  32: '-ml-2',
  34: '-ml-2',
  40: '-ml-2.5',
  52: '-ml-3',
};

/** Overlapping avatars (4/8/10px by size) with a 2px white ring and a "+N" bubble. */
export function AvatarGroup({ people, max = 4, size = 32, className }: AvatarGroupProps) {
  const shown = people.slice(0, max);
  const hidden = people.length - shown.length;
  const label = people.map((p) => p.name).join(', ');

  return (
    <span role="group" aria-label={label} className={cn('inline-flex items-center', className)}>
      {shown.map((person, index) => (
        <Avatar
          key={`${person.name}-${index}`}
          name={person.name}
          initials={person.initials}
          tone={person.tone}
          size={size}
          aria-hidden
          className={cn('ring-2 ring-white', index > 0 && OVERLAP[size])}
        />
      ))}
      {hidden > 0 && (
        <span
          aria-hidden
          className={cn(
            OVERLAP[size],
            'inline-grid shrink-0 place-items-center rounded-full bg-mist leading-none font-bold text-ink ring-2 ring-white',
            size === 24
              ? 'size-6 text-[10px]'
              : size === 32
                ? 'size-8 text-[11px]'
                : 'size-10 text-xs',
          )}
        >
          +{hidden}
        </span>
      )}
    </span>
  );
}
