import { cn } from '@/lib/cn';

export interface SkeletonProps {
  /** Size and shape utilities, e.g. "h-[9px] w-44 rounded-full". */
  className?: string;
}

/**
 * One silver placeholder block (19, loading state) with the shared soft sweep (.skeleton in
 * globals.css; none under reduced motion). Hidden from assistive tech.
 */
export function Skeleton({ className }: SkeletonProps) {
  return <span aria-hidden className={cn('skeleton block', className)} />;
}

export interface SkeletonRowsProps {
  /** Placeholder rows. 19 shows three. */
  rows?: number;
  className?: string;
}

/**
 * List placeholder rows (19): a 38px tile, a 176px bar and a 101px bar, rows 54px apart.
 * Decorative only: the parent announces loading (see the admin loading.tsx).
 */
export function SkeletonRows({ rows = 3, className }: SkeletonRowsProps) {
  return (
    <ul aria-hidden className={cn('grid gap-4', className)}>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex items-center gap-3.5">
          <Skeleton className="size-[38px] shrink-0 rounded-[10px]" />
          <span className="grid min-w-0 flex-1 gap-[7px]">
            <Skeleton className="h-[9px] w-full max-w-44 rounded-full" />
            <Skeleton className="h-[7px] w-full max-w-[101px] rounded-full" />
          </span>
        </li>
      ))}
    </ul>
  );
}
