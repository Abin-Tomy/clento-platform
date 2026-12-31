'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Modal } from './Modal';

/** The side panel's sheet: open() from the list, before or after knowing whether there is one. */
export function useSheet(initial = false) {
  const [isOpen, setOpen] = useState(initial);
  return { isOpen, open: () => setOpen(true), close: () => setOpen(false) };
}

/** Where the page puts its list and panel side by side, by the width of its @container. */
const BESIDE = {
  960: '@max-[960px]:hidden',
  1100: '@max-[1100px]:hidden',
} as const;

/**
 * A panel beside a list. Where there is no room beside it (phones, tablets, a small window), the
 * panel is a sheet that opens over the list when a row is picked, instead of sitting unseen
 * below it. CSS decides which one it is, so the first paint is right; the empty marker left
 * behind tells the script.
 */
export function SidePanel({
  sheet,
  title,
  besideFrom = 960,
  sheetWidth = 460,
  children,
}: {
  sheet: ReturnType<typeof useSheet>;
  /** Names the sheet for screen readers, e.g. the customer's name. */
  title: string;
  /** The width of the page's @container from which its grid has a column for the panel. */
  besideFrom?: keyof typeof BESIDE;
  /** Widest the sheet gets, in px. */
  sheetWidth?: number;
  children: ReactNode;
}) {
  const marker = useRef<HTMLDivElement>(null);
  const [asSheet, setAsSheet] = useState(false);

  useEffect(() => {
    const el = marker.current;
    if (!el?.parentElement) return;
    const measure = () => setAsSheet(getComputedStyle(el).display === 'none');
    const observer = new ResizeObserver(measure);
    observer.observe(el.parentElement);
    // A window that only gets shorter can turn into the phone layout too.
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  return (
    <>
      <div ref={marker} className={cn('contents phone:hidden', BESIDE[besideFrom])}>
        {!asSheet && children}
      </div>
      {asSheet && (
        <Modal
          open={sheet.isOpen}
          onClose={sheet.close}
          title={title}
          header="close"
          padding="none"
          placement="side"
          maxWidth={sheetWidth}
        >
          <div className="sheet-body">{children}</div>
        </Modal>
      )}
    </>
  );
}
