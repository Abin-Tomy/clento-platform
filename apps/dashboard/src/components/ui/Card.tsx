import Link from 'next/link';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export type CardElement = 'div' | 'section' | 'article' | 'aside' | 'li' | 'nav';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Default true: the token padding (26px 28px). Set false for edge-to-edge content. */
  padded?: boolean;
  as?: CardElement;
}

function makeCard(surface: string, displayName: string) {
  function CardComponent({ padded = true, as: Tag = 'div', className, ...rest }: CardProps) {
    return <Tag {...rest} className={cn(surface, !padded && 'p-0', className)} />;
  }
  CardComponent.displayName = displayName;
  return CardComponent;
}

/** Large card: surface gradient, 44/44/44/14 radius. */
export const Card = makeCard('card-surface', 'Card');
/** Small card: surface gradient, 28px radius. */
export const CardSm = makeCard('card-surface-sm', 'CardSm');
/** Dark card: ink to dark-end gradient, white text. */
export const CardDark = makeCard('card-dark', 'CardDark');

export interface CardHeaderProps {
  title: ReactNode;
  /** Optional right-aligned link, e.g. "View all". */
  action?: { label: string; href: string };
  /** Heading level for the title. Defaults to h2. */
  as?: 'h2' | 'h3';
  className?: string;
}

export function CardHeader({ title, action, as: Heading = 'h2', className }: CardHeaderProps) {
  return (
    <div className={cn('mb-4 flex items-center justify-between gap-4', className)}>
      <Heading className="text-[15px] leading-tight font-bold tracking-[-0.01em]">{title}</Heading>
      {action && (
        <Link
          href={action.href}
          className={cn(
            'shrink-0 rounded-sm text-xs font-semibold text-violet-ink underline underline-offset-[3px] hover:text-ink',
            FOCUS_RING,
          )}
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}
