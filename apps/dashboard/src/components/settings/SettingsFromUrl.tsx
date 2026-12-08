'use client';

import { useSearchParams } from 'next/navigation';
import type { SettingsData } from '@/types/team';
import { SettingsBoard, parseSettingsTab } from './SettingsBoard';

/**
 * Reads ?tab= in the browser so the page stays prerendered: the static HTML shows the Team and
 * roles tab (the Suspense fallback). Unknown values fall back to it.
 */
export function SettingsFromUrl({ data }: { data: SettingsData }) {
  const params = useSearchParams();
  return <SettingsBoard data={data} tab={parseSettingsTab(params.get('tab'))} />;
}
