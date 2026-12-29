import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SKELETON_VIEWS, type SkeletonView } from '@/components/skeletons/pages';
import { parseEnum } from '@/lib/list';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export const metadata: Metadata = { title: 'Skeletons', robots: { index: false } };

const VIEWS = Object.keys(SKELETON_VIEWS) as SkeletonView[];

/**
 * Every route's loading skeleton, full frame, to compare with the real page:
 * /dev/skeletons?view=orders. Development only, not in the nav.
 */
export default async function SkeletonsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.NODE_ENV === 'production') notFound();
  const view = parseEnum((await searchParams).view, VIEWS) ?? 'overview';
  const Composition = SKELETON_VIEWS[view];

  return (
    <>
      <Composition />
      {/* View switcher, floating over the frame so the composition keeps its real layout. */}
      <nav
        aria-label="Skeleton views"
        className="fixed right-4 bottom-4 z-30 flex max-w-[640px] flex-wrap justify-end gap-1.5 rounded-[22px] border border-card-border bg-popup p-2 text-[11px] shadow-xl shadow-black/10"
      >
        {VIEWS.map((v) => (
          <Link
            key={v}
            href={`/dev/skeletons?view=${v}`}
            aria-current={v === view ? 'page' : undefined}
            className={cn(
              'rounded-full px-2.5 py-1 font-semibold',
              v === view ? 'bg-ink text-on-ink' : 'bg-mist text-ink hover:bg-chip',
              FOCUS_RING,
            )}
          >
            {v}
          </Link>
        ))}
      </nav>
    </>
  );
}
