'use client';

/* Step 13 overlay demos for the dev showcase. Inline sample values only (not mock data). */
import { useState } from 'react';
import {
  CheckCircle,
  DotsThree,
  MagnifyingGlass,
  PencilSimple,
  Trash,
  WarningCircle,
} from '@phosphor-icons/react/ssr';
import { CityMenu } from '@/components/overlays/CityMenu';
import { NotificationsBell } from '@/components/overlays/NotificationsBell';
import { useQuickSearch } from '@/components/overlays/QuickSearch';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Menu } from '@/components/ui/Menu';
import { SkeletonRows } from '@/components/ui/Skeleton';
import { Switch } from '@/components/ui/Switch';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';
import type { AppNotification } from '@/types/notification';
import type { City } from '@/types/team';

const DEMO_CITIES: City[] = [
  { id: 'demo-hyd', name: 'Hyderabad', status: 'live' },
  { id: 'demo-blr', name: 'Bengaluru', status: 'planned' },
];

const DEMO_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'demo-1',
    kind: 'booking',
    title: 'Booking #BK-0001 has no staff',
    ago: '10 min ago',
    context: 'Sample site',
    href: '/dev/components',
    unread: true,
  },
  {
    id: 'demo-2',
    kind: 'stock',
    title: 'Sample product is low on stock',
    ago: '1 h ago',
    context: '12 left',
    href: '/dev/components',
    unread: true,
  },
  {
    id: 'demo-3',
    kind: 'complaint',
    title: 'New complaint #CP-0001',
    ago: 'Yesterday',
    context: 'High',
    href: '/dev/components',
    unread: false,
  },
];

/** Menu (row actions), the city switcher, quick search and the notifications drawer. */
export function OverlayTriggersDemo() {
  const openSearch = useQuickSearch();
  const { toast } = useToast();
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Menu
        label="Row actions"
        items={[
          {
            id: 'edit',
            label: 'Change role',
            icon: PencilSimple,
            onSelect: () => toast({ title: 'Change role picked' }),
          },
          {
            id: 'remove',
            label: 'Remove',
            icon: Trash,
            danger: true,
            disabled: true,
            disabledReason: 'Disabled items keep focus and explain why in a tooltip.',
          },
        ]}
        trigger={(props) => (
          <button
            {...props}
            type="button"
            aria-label="Row actions"
            className={cn(
              'grid size-10 place-items-center rounded-full bg-mist hover:bg-cream',
              FOCUS_RING,
            )}
          >
            <DotsThree size={20} weight="bold" aria-hidden />
          </button>
        )}
      />
      <CityMenu cities={DEMO_CITIES} />
      <NotificationsBell notifications={DEMO_NOTIFICATIONS} />
      <Button variant="secondary" icon={MagnifyingGlass} onClick={openSearch}>
        Quick search (Ctrl K)
      </Button>
    </div>
  );
}

/** Toast variants from 19: success and error, both with Undo. */
export function ToastVariantsDemo() {
  const { toast } = useToast();
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        icon={CheckCircle}
        onClick={() =>
          toast({
            variant: 'success',
            title: 'Product saved',
            description: 'Floor cleaner 5 L is live',
            actionLabel: 'Undo',
            onAction: () => toast({ title: 'Change undone' }),
          })
        }
      >
        Success with Undo
      </Button>
      <Button
        icon={WarningCircle}
        variant="secondary"
        onClick={() =>
          toast({
            variant: 'error',
            title: 'Could not assign staff',
            description: 'Imran is on leave on that date',
            actionLabel: 'Undo',
          })
        }
      >
        Error with Undo
      </Button>
    </div>
  );
}

/** The loading skeleton, forced on by default so it can be inspected. */
export function SkeletonDemo() {
  const [force, setForce] = useState(true);
  return (
    <div className="grid gap-4">
      <Switch checked={force} onCheckedChange={setForce} label="Force the loading state" />
      <Card className="max-w-[360px]" aria-busy={force}>
        {force ? (
          <>
            <SkeletonRows />
            <p className="mt-6 text-[11px] text-muted">Loading state</p>
          </>
        ) : (
          <p className="text-[13px]">Loaded content shows here.</p>
        )}
      </Card>
    </div>
  );
}
