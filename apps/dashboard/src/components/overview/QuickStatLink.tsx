import Link from 'next/link';
import type { Icon } from '@phosphor-icons/react';
import { CaretRight } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export interface QuickStatLinkProps {
  href: string;
  icon: Icon;
  label: string;
  value: string;
}

/** 03-overview right column: 70px mist pill with a white icon circle, linking to its page. */
export function QuickStatLink({ href, icon: IconComponent, label, value }: QuickStatLinkProps) {
  return (
    <Link
      href={href}
      className={cn(
        'flex h-[70px] items-center gap-[15px] rounded-full bg-mist pr-4 pl-3 transition-colors hover:bg-mist-strong motion-reduce:transition-none',
        FOCUS_RING,
      )}
    >
      <span
        aria-hidden
        className="grid size-[46px] shrink-0 place-items-center rounded-full bg-white"
      >
        <IconComponent size={22} weight="duotone" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[11px] leading-[14px] text-muted">{label}</span>
        <span className="mt-px text-[20px] leading-6 font-bold tracking-[-0.03em] tabular-nums">
          {value}
        </span>
      </span>
      <CaretRight aria-hidden size={18} weight="bold" className="shrink-0" />
    </Link>
  );
}
