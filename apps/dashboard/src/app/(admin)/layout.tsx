import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Topbar } from '@/components/layout/Topbar';
import { QuickSearchProvider } from '@/components/overlays/QuickSearch';
import { ToastProvider } from '@/components/ui/Toast';
import { getNavBadges } from '@/lib/data/nav';
import { getNotifications } from '@/lib/data/notifications';
import { getSearchIndex } from '@/lib/data/searchIndex';
import { getSessionBaseline } from '@/lib/data/session';
import { getCities } from '@/lib/data/team';

/*
 * Rail badges, notifications, cities and the quick search index come from the data layer. They
 * use no request data (cookies, headers, search params), so static pages stay static and get
 * them at build time.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const [badges, session, notifications, cities, searchIndex] = await Promise.all([
    getNavBadges(),
    getSessionBaseline(),
    getNotifications(),
    getCities(),
    getSearchIndex(),
  ]);
  return (
    <ToastProvider>
      <QuickSearchProvider index={searchIndex}>
        <AppShell
          topbar={<Topbar notifications={notifications} cities={cities} />}
          badges={badges}
          session={session}
        >
          {children}
        </AppShell>
      </QuickSearchProvider>
    </ToastProvider>
  );
}
