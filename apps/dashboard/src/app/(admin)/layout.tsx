import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Topbar } from '@/components/layout/Topbar';
import { AccountProvider } from '@/components/session/AccountProvider';
import { SessionProvider } from '@/components/session/SessionProvider';
import { InlineScript } from '@/components/session/InlineScript';
import { TabSession } from '@/components/session/TabSession';
import { TAB_COVER_SCRIPT } from '@/components/session/tabMarker';
import { QuickSearchProvider } from '@/components/overlays/QuickSearch';
import { ToastProvider } from '@/components/ui/Toast';
import { getAccount } from '@/lib/data/account';
import { apiBaseUrl } from '@/lib/data/api/session';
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
  // API mode: closing the tab signs out unless Remember me was ticked (TabSession).
  const signedIn = apiBaseUrl() !== null;
  return (
    <ToastProvider>
      {signedIn && <InlineScript html={TAB_COVER_SCRIPT} />}
      {signedIn && <TabSession />}
      <AccountProvider account={account}>
        <SessionProvider baseline={session}>
          <QuickSearchProvider index={searchIndex}>
            <AppShell topbar={<Topbar notifications={notifications} />} badges={badges}>
              {children}
            </AppShell>
          </QuickSearchProvider>
        </SessionProvider>
      </AccountProvider>
    </ToastProvider>
  );
}
