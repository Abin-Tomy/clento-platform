import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Topbar } from '@/components/layout/Topbar';
import { ToastProvider } from '@/components/ui/Toast';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <AppShell topbar={<Topbar />}>{children}</AppShell>
    </ToastProvider>
  );
}
