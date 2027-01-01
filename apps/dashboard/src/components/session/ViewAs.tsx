'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { Eye, LockKey, X } from '@phosphor-icons/react/ssr';
import { PageFrame } from '@/components/layout/PageFrame';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { NAV_GROUPS, NAV_HOME, areaOf, isActive } from '@/config/nav';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import { useAccount } from './AccountProvider';

/** "Viewing as Venu N." with Exit, while Settings' View as this person is on. */
export function ViewAsPill({ className }: { className?: string }) {
  const { viewAs, setViewAs, user } = useAccount();
  const router = useRouter();
  if (!viewAs) return null;
  return (
    <div
      role="status"
      className={cn(
        'flex h-10 min-w-0 items-center gap-2 rounded-full bg-sky pr-1 pl-3.5 text-[13px] text-black',
        className,
      )}
    >
      <Eye size={18} weight="duotone" aria-hidden className="shrink-0" />
      <span className="min-w-0 truncate">
        Viewing as <span className="font-bold">{viewAs.name}</span>
        <span className="@max-[1180px]/content:hidden phone:inline">, {user?.role}</span>
      </span>
      <button
        type="button"
        onClick={() => {
          setViewAs(null);
          router.push('/settings');
        }}
        className={cn(
          'ml-auto flex h-8 shrink-0 items-center gap-1 rounded-full bg-black px-3 text-[12px] font-semibold text-white',
          FOCUS_RING,
        )}
      >
        <X size={12} weight="bold" aria-hidden />
        Exit
      </button>
    </div>
  );
}

/**
 * Shows a page only to people whose role has its area (the same check that hides it from the
 * menu). With the API the data is refused there too; this keeps the page itself from opening.
 */
export function AreaGuard({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { permissions, home } = useAccount();
  // Overview is not for everyone: they go to their own first page (also right after signing in).
  const elsewhere = isActive(pathname, NAV_HOME) && home.href !== NAV_HOME;
  useEffect(() => {
    if (elsewhere) router.replace(home.href);
  }, [elsewhere, home.href, router]);
  const items = NAV_GROUPS.flatMap((g) => g.items);
  if (elsewhere) return null;
  const item = items.find((i) => isActive(pathname, i.href));
  const area = areaOf(pathname);
  if (!item || !area || permissions.includes(area)) return children;
  const first = items.find((i) => i.area && permissions.includes(i.area));
  return (
    <PageFrame
      header={
        <PageHeader
          breadcrumb={item.label}
          title={item.label}
          subtitle="This page is not part of your role."
          spacing="tight"
        />
      }
    >
      <Card className="mt-[3px]">
        <EmptyState
          icon={LockKey}
          title="You cannot open this page"
          description="Your role does not include it. Ask the Super admin or a Main admin if you need it."
          action={
            <Button href={first?.href ?? home.href} size="sm">
              Go to {first?.label ?? home.label}
            </Button>
          }
        />
      </Card>
    </PageFrame>
  );
}
