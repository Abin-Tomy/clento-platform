import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Topbar } from '@/components/layout/Topbar';
import { AccountProvider } from '@/components/session/AccountProvider';
import { QuickSearchProvider } from '@/components/overlays/QuickSearch';
import { ToastProvider } from '@/components/ui/Toast';
import { getAccount } from '@/lib/data/account';
import { getNavBadges } from '@/lib/data/nav';
import { getNotifications } from '@/lib/data/notifications';
import { getSearchIndex } from '@/lib/data/searchIndex';
import { getSessionBaseline } from '@/lib/data/session';

/*
 * Rail badges, notifications, the signed-in admin and their cities, and the quick search index come from the data layer. They
 * use no request data (cookies, headers, search params), so static pages stay static and get
 * them at build time.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const [badges, session, notifications, account, searchIndex] = await Promise.all([
    getNavBadges(),
    getSessionBaseline(),
    getNotifications(),
    getAccount(),
    getSearchIndex(),
  ]);
  return (
    <ToastProvider>
      <AccountProvider account={account}>
        <QuickSearchProvider index={searchIndex}>
          <AppShell
            topbar={<Topbar notifications={notifications} />}
            badges={badges}
            session={session}
          >
            {children}
          </AppShell>
        </QuickSearchProvider>
      </AccountProvider>
    </ToastProvider>
  );
}
