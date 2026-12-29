'use client';

import { useLayoutEffect } from 'react';
import { watchTheme } from '@/lib/theme';

/** Keeps the page's theme in step with the saved choice and the other tabs. */
export function ThemeSync() {
  useLayoutEffect(watchTheme, []);
  return null;
}
