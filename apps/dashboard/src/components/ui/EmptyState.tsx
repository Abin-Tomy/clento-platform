import type { ReactNode } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  title: string;
  description?: string;
  /** Icon in a silver tile above the title, e.g. for a search with no results. */
  icon?: Icon;
  /**
   * An <Illustration> rendered by a server parent (19: "No products yet"). Passed as a node so
   * this component has no server-only imports and works in client lists too.
   */
  illustration?: ReactNode;
  /** Usually a primary <Button>. */
  action?: ReactNode;
  /** Heading level for the title. Defaults to h2. */
  as?: 'h2' | 'h3';
  className?: string;
}

/** Empty list or panel (19-overlays-states): a visual, a title, one line and an optional action. */
export function EmptyState({
  title,
  description,
  icon: TileIcon,
  illustration,
  action,
  as: Heading = 'h2',
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-8 text-center', className)}>
      {TileIcon ? (
        <span
          aria-hidden
          className="grid size-12 place-items-center rounded-2xl bg-silver-soft text-ink"
        >
          <TileIcon size={22} weight="duotone" />
        </span>
      ) : (
        illustration
      )}
      <Heading className={cn('title', TileIcon ? 'mt-3.5 text-[19px]' : 'mt-4 text-[22px]')}>
        {title}
      </Heading>
      {description && <p className="mt-1.5 max-w-xs text-xs text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
