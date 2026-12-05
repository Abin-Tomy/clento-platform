'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { hrefWith, type ParamPatch } from '@/lib/list';

export interface NavigateOptions {
  /** Replace the history entry instead of adding one (search typing). Default false. */
  replace?: boolean;
  /** Drop ?page= so the change lands on page 1. Default true. */
  resetPage?: boolean;
  /** Runs inside the same transition, before navigating: set optimistic state here. */
  before?: () => void;
}

/**
 * Reads and writes list state in the URL. The server page reads the same params from its
 * searchParams prop, so reload, back/forward and shared links all give the same view.
 * Must render below a Suspense boundary on statically prerendered routes.
 */
export function useListParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  function href(patch: ParamPatch, resetPage = true): string {
    return hrefWith(pathname, searchParams, resetPage ? { page: null, ...patch } : patch);
  }

  function navigate(patch: ParamPatch, options: NavigateOptions = {}) {
    const { replace = false, resetPage = true, before } = options;
    const target = href(patch, resetPage);
    startTransition(() => {
      before?.();
      if (replace) router.replace(target, { scroll: false });
      else router.push(target, { scroll: false });
    });
  }

  return { href, navigate, isPending, get: (key: string) => searchParams.get(key) };
}
