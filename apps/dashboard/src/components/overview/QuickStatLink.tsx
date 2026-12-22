import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Icon } from '@phosphor-icons/react';
import { CaretRight } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export interface QuickStatLinkProps {
  href: string;
  icon: Icon;
  label: string;
  value: ReactNode;
  /** Two in a row (step 19): a 40px icon circle and tighter gaps, so labels stay on one line. */
  compact?: boolean;
}

/** 03-overview right column: 70px mist pill with a white icon circle, linking to its page. */
export function QuickStatLink({
  href,
  icon: IconComponent,
  label,
  value,
  compact = false,
}: QuickStatLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        'group flex h-[70px] min-w-0 items-center rounded-full bg-mist transition-colors duration-200 hover:bg-mist-strong motion-reduce:transition-none',
        compact ? 'gap-2.5 pr-3.5 pl-3 phone:gap-1 phone:pl-[18px]' : 'gap-[15px] pr-4 pl-3',
        FOCUS_RING,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'grid shrink-0 place-items-center rounded-full bg-white',
          compact ? 'size-10 phone:hidden' : 'size-[46px]',
        )}
      >
        <IconComponent size={22} weight="duotone" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[11px] leading-[14px] text-muted phone:tracking-tight">
          {label}
        </span>
        <span className="mt-px text-[20px] leading-6 font-bold tracking-[-0.03em] tabular-nums">
          {value}
        </span>
      </span>
      <CaretRight
        aria-hidden
        size={18}
        weight="bold"
        className="shrink-0 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
      />
    </Link>
  );
}
