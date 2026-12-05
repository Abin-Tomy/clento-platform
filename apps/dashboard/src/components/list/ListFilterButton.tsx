import type { Icon } from '@phosphor-icons/react';
import { Funnel } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import { listControlShell, type ListSurface } from './controls';

export interface ListFilterButtonProps {
  /** Visible text, e.g. "Filters" (05-bookings) or "More" (07-orders). */
  label: string;
  /** Defaults to a funnel. */
  icon?: Icon;
  surface?: ListSurface;
  onClick?: () => void;
  className?: string;
}

/**
 * The toolbar button that opens extra filters, in the same 36px pill as ListSearch and
 * ListSelect. It opens nothing yet: the filters panel is an overlay, a later step.
 */
export function ListFilterButton({
  label,
  icon: IconComponent = Funnel,
  surface = 'page',
  onClick,
  className,
}: ListFilterButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        listControlShell(surface),
        'gap-2 px-3.5 hover:text-ink',
        FOCUS_RING,
        className,
      )}
    >
      <IconComponent size={14} weight="duotone" aria-hidden />
      {label}
    </button>
  );
}
