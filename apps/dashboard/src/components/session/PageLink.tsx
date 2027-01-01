'use client';

import type { ComponentProps } from 'react';
import { TextLink } from '@/components/detail/parts';
import { areaOf } from '@/config/nav';
import { useAccount } from './AccountProvider';

/** Whether the person signed in may open a page of the dashboard. */
export function useCanOpen(): (href: string) => boolean {
  const { permissions } = useAccount();
  return (href) => {
    const area = areaOf(href);
    return area === undefined || permissions.includes(area);
  };
}

/** A link to another page, or only its text for someone whose role does not include that page. */
export function PageLink({ href, children, ...rest }: ComponentProps<typeof TextLink>) {
  const canOpen = useCanOpen();
  return canOpen(href) ? (
    <TextLink href={href} {...rest}>
      {children}
    </TextLink>
  ) : (
    <span className="font-semibold">{children}</span>
  );
}
