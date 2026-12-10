import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * A control that is not built yet, with a short reason on hover and keyboard focus. Give the
 * child aria-disabled="true" (it stays focusable, so keyboard users reach the reason) and pass
 * the id to its aria-describedby. The hint opens below, lined up with the trailing edge.
 */
export function DisabledHint({
  reason,
  className,
  children,
}: {
  reason: string;
  className?: string;
  children: (describedBy: string) => ReactNode;
}) {
  const id = useId();
  return (
    <span className={cn('group relative inline-flex cursor-not-allowed', className)}>
      {children(id)}
      <span
        id={id}
        role="tooltip"
        className="pointer-events-none absolute top-[calc(100%+6px)] right-0 z-30 w-max max-w-[240px] rounded-xl bg-toast px-3 py-2 text-[11px] leading-4 font-medium text-white opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none"
      >
        {reason}
      </span>
    </span>
  );
}
