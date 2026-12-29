import Link from 'next/link';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import { ScrollArea } from './ScrollArea';

export type CardElement = 'div' | 'section' | 'article' | 'aside' | 'li' | 'nav';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Default true: the token padding (26px 28px). Set false for edge-to-edge content. */
  padded?: boolean;
  as?: CardElement;
  /**
   * A flex column that sizes to its content, up to its parent's height (step 15): header and
   * toolbar parts keep their size, and once the content is taller than the room left, one child
   * with min-h-0 flex-1 scrolls (a ScrollArea or DataTable fill) and anything after it stays
   * pinned at the bottom. In a grid row the card stretches to the row like any grid item.
   * 'stretch' always takes the full height (step 14), for lists that fill their page anyway.
   */
  fill?: boolean | 'stretch';
}

function makeCard(surface: string, displayName: string) {
  function CardComponent({
    padded = true,
    as: Tag = 'div',
    fill = false,
    className,
    ...rest
  }: CardProps) {
    return (
      <Tag
        {...rest}
        className={cn(
          surface,
          !padded && 'p-0',
          fill && 'flex min-h-0 flex-col overflow-hidden',
          fill === 'stretch' ? 'flex-1' : fill && 'flex-[0_1_auto]',
          className,
        )}
      />
    );
  }
  CardComponent.displayName = displayName;
  return CardComponent;
}

/** Large card: surface gradient, 44/44/44/14 radius. */
export const Card = makeCard('card-surface', 'Card');
/** Small card: surface gradient, 28px radius. */
export const CardSm = makeCard('card-surface-sm', 'CardSm');
/** Dark card: navy to slate-deep gradient, white text. */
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
            'touch-area shrink-0 rounded-sm text-xs font-semibold text-slate-deep underline underline-offset-[3px] hover:text-ink',
            FOCUS_RING,
          )}
        >
          {action.label}
        </Link>
      )}
    </div>
  );
}

export interface CardBodyProps {
  children: ReactNode;
  /** Edge fades while more content exists. Default both. */
  fade?: 'none' | 'top' | 'bottom' | 'both';
  className?: string;
}

/**
 * The scrolling body of a Card fill (step 14). It reaches 16px into the card's right padding so
 * the 6px scrollbar sits near the card edge while the content keeps the card's 28px inset.
 */
export function CardBody({ children, fade = 'both', className }: CardBodyProps) {
  return (
    <ScrollArea fade={fade} className={cn('-mr-4 min-h-0 flex-1 pr-2.5', className)}>
      {children}
    </ScrollArea>
  );
}
