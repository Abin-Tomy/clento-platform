'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useLiveStock } from '@/components/session/SessionProvider';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { cn } from '@/lib/cn';
import { lowStockLines, stockAt } from '@/lib/data/rules';
import { formatNumber } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';

function names(items: Array<{ name: string }>): string {
  const [a, b] = items;
  return b ? `${a.name} and ${b.name} are` : `${a.name} is`;
}

/*
 * Taller screens leave this card room under the text (the chart beside it grows), so it names the
 * products instead of standing half empty: three from 880px tall, all of the first five from
 * 1000px. Below that the sentence naming the lowest two stays.
 */
const LISTED = 5;
const rowShows = (i: number) =>
  i < 3 ? 'hidden [@media(min-height:880px)]:block' : 'hidden [@media(min-height:1000px)]:block';

/**
 * 03-overview low stock alert. Client side so it follows stock adjustments made in this
 * session; the list starts from the same stock lines as the server count.
 */
export function LowStockCardView({
  illustration,
  className,
}: {
  illustration: ReactNode;
  className?: string;
}) {
  const items = lowStockLines(useLiveStock());
  if (items.length === 0) return null;
  const count = items.length;

  return (
    <Card
      as="section"
      aria-labelledby="low-stock-title"
      className={cn(
        'relative flex min-h-[189px] flex-col overflow-hidden pt-7 pl-[29px] phone:pt-5 phone:pl-4 [@media(max-height:740px)]:min-h-[172px] [@media(max-height:740px)]:pt-5',
        className,
      )}
    >
      {/* First, so the text sits above it without a z-index (see HeroCard). */}
      {illustration}
      <h2
        id="low-stock-title"
        className="relative max-w-[165px] text-[15px] leading-[19px] font-semibold tracking-[-0.01em] phone:max-w-[140px] [@media(min-height:880px)]:max-w-none"
      >
        {count} {count === 1 ? 'product is' : 'products are'} low on stock
      </h2>
      {/* The two lowest against their reorder level. */}
      <p className="relative mt-[6px] max-w-[184px] text-[11px] leading-[17px] text-muted phone:max-w-[135px] [@media(min-height:880px)]:hidden">
        {names(items.slice(0, 2))} below reorder level.
      </p>
      <ul className="relative mt-2">
        {items.slice(0, LISTED).map((line, i) => (
          <li
            key={line.productId}
            className={cn('border-b border-line-soft last:border-0', rowShows(i))}
          >
            <Link
              href={`/products/${line.productId}`}
              className={cn(
                'flex h-[35px] items-center justify-between gap-4 rounded-sm text-[12px] hover:text-link touch:h-11 [@media(min-height:1000px)]:h-10',
                FOCUS_RING,
              )}
            >
              <span className="truncate font-medium">{line.name}</span>
              <span className="shrink-0 text-muted tabular-nums">
                {formatNumber(stockAt(line, 'all').available)} left, reorder at{' '}
                {formatNumber(line.reorderLevel)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Button
        // Starts an order with the vendor of the product that is lowest.
        href={`/vendors/orders/new?product=${items[0].productId}`}
        size="sm"
        className="relative mt-[6px] self-start [@media(min-height:880px)]:mt-auto"
      >
        Reorder now
      </Button>
    </Card>
  );
}
