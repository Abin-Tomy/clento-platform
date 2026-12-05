import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Topbar } from '@/components/layout/Topbar';
import { ToastProvider } from '@/components/ui/Toast';
import { getNavBadges } from '@/lib/data/nav';

/*
 * Rail badges come from the data layer. They use no request data (cookies, headers, search
 * params), so static pages stay static and get the counts at build time.
 */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const badges = await getNavBadges();
  return (
    <ToastProvider>
      <AppShell topbar={<Topbar />} badges={badges}>
        {children}
      </AppShell>
    </ToastProvider>
  );
}
