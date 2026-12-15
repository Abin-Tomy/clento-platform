import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type AvatarSize = 24 | 32 | 34 | 40 | 52;
export type AvatarTone = 'ink' | 'lavender' | 'mist' | 'violet' | 'graphite' | 'white';

const SIZES: Record<AvatarSize, string> = {
  24: 'size-6 text-[11px]',
  32: 'size-8 text-xs',
  // 18-settings team members.
  34: 'size-[34px] text-xs',
  40: 'size-10 text-sm',
  // 03-overview staff on duty.
  52: 'size-[52px] text-[17px]',
};

const TONES: Record<AvatarTone, string> = {
  ink: 'bg-ink text-white',
  lavender: 'bg-lavender text-ink',
  // 1px line border so it stays visible on mist fills and card surfaces.
  mist: 'border border-line bg-mist text-ink',
  violet: 'bg-violet text-white',
  graphite: 'bg-graphite-2 text-white',
  // For counts such as "+8" on card surfaces.
  white: 'bg-white text-ink ring-1 ring-line ring-inset',
};

export interface AvatarProps extends HTMLAttributes<HTMLSpanElement> {
  /** Full name: used for the accessible label and, if initials are omitted, to derive them. */
  name: string;
  initials?: string;
  size?: AvatarSize;
  tone?: AvatarTone;
}

export function initialsOf(name: string): string {
  const parts = name.split(/\s+/).filter(Boolean);
  // Words that start with a letter: "Phenyl 5 L" gives PL, not P5.
  const words = parts.filter((part) => /^\p{L}/u.test(part));
  return (words.length ? words : parts)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function Avatar({
  name,
  initials,
  size = 32,
  tone = 'ink',
  className,
  ...rest
}: AvatarProps) {
  return (
    <span
      role="img"
      aria-label={name}
      {...rest}
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full leading-none font-bold select-none',
        SIZES[size],
        TONES[tone],
        className,
      )}
    >
      <span aria-hidden>{initials ?? initialsOf(name)}</span>
    </span>
  );
}
