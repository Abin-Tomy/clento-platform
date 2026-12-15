import { Card } from '@/components/ui/Card';
import { SkeletonRows } from '@/components/ui/Skeleton';

/*
 * Shown inside the admin shell (rail and topbar stay usable) while a page's data streams in
 * (19, loading state). Most pages are static, so it mostly appears on the dynamic ones.
 */
export default function AdminLoading() {
  return (
    <div role="status" aria-live="polite" className="pt-2">
      <span className="sr-only">Loading the page</span>
      <Card className="max-w-[360px]">
        <SkeletonRows />
        <p aria-hidden className="mt-6 text-[11px] text-muted">
          Loading
        </p>
      </Card>
    </div>
  );
}
