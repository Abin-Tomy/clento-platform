import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Illustration, type IllustrationName } from './Illustration';

export interface EmptyStateProps {
  title: string;
  description?: string;
  illustration?: IllustrationName;
  illustrationHeight?: number;
  /** Usually a <Button>. */
  action?: ReactNode;
  /** Heading level for the title. Defaults to h2. */
  as?: 'h2' | 'h3';
  className?: string;
}

export function EmptyState({
  title,
  description,
  illustration = 'empty',
  illustrationHeight = 96,
  action,
  as: Heading = 'h2',
  className,
}: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-8 text-center', className)}>
      <Illustration name={illustration} height={illustrationHeight} />
      <Heading className="title mt-4 text-[22px]">{title}</Heading>
      {description && <p className="mt-1.5 max-w-xs text-xs text-muted">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
