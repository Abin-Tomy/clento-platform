import type { ReactNode } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { Topbar } from '@/components/layout/Topbar';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <AppShell topbar={<Topbar />}>{children}</AppShell>;
}
