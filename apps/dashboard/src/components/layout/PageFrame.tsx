import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { ScrollArea } from '@/components/ui/ScrollArea';

export interface PageFrameProps {
  /** Breadcrumb, title, subtitle and actions: usually a <PageHeader>. Never scrolls. */
  header: ReactNode;
  /** KPI row under the header. Never scrolls. */
  summary?: ReactNode;
  /**
   * inside (default): the body fills the remaining height and its cards scroll internally
   * (Card fill, DataTable fill). page: the body scrolls as one slim ScrollArea.
   */
  scroll?: 'inside' | 'page';
  /** Classes for the body, e.g. the gap above the first card. */
  bodyClassName?: string;
  children: ReactNode;
}

/*
 * Page template for the fixed shell (step 14). The frame is exactly the main region's height.
 * inside: the body keeps at least 360px; when the viewport is shorter than the
 * header, KPI row and that minimum, the frame overflows and the shell's main ScrollArea takes
 * over, so nothing becomes unreachable.
 * page: the body is a ScrollArea pulled out to the content's right edge, so its scrollbar sits
 * at the window edge and the cards keep their x positions (6px gutter allowed for).
 * Margins: a summary sits in the header's block, so its top margin still collapses with the
 * header's 8px (mt-[11px] gives 11px). The body does not: its first child's top margin adds to
 * the 8px, so pages use 8px less there (mt-[3px] for the step 13 gap of 11px, mt-1 for 12px).
 * Phones: both kinds are natural height and the document scrolls.
 */
export function PageFrame({
  header,
  summary,
  scroll = 'inside',
  bodyClassName,
  children,
}: PageFrameProps) {
  return (
    // page-enter: a short fade and rise each time a page mounts (globals.css).
    <div className="page-enter flex h-full min-h-0 flex-col phone:block phone:h-auto phone:pt-4">
      <div className="shrink-0">
        {header}
        {summary}
      </div>
      {scroll === 'inside' ? (
        <div
          data-page-body="inside"
          className={cn(
            'flex min-h-[360px] flex-1 flex-col pb-[18px] phone:min-h-0',
            bodyClassName,
          )}
        >
          {children}
        </div>
      ) : (
        <ScrollArea
          data-page-body="page"
          fade="top"
          className={cn(
            'min-h-0 flex-1 phone:overflow-visible',
            '-mr-[calc(var(--content-right)-6px)] pr-[calc(var(--content-right)-12px)] pb-8 phone:mr-0 phone:pr-0 phone:pb-0',
            bodyClassName,
          )}
        >
          {children}
        </ScrollArea>
      )}
    </div>
  );
}
