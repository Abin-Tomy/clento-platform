'use client';

import { useState, type ReactNode } from 'react';
import { usePhone } from '@/lib/use-phone';
import { Modal } from './Modal';

/** Whether a SidePanel's sheet is showing. Only matters on phones. */
export function useSheet(initial = false) {
  const [isOpen, setOpen] = useState(initial);
  return { isOpen, open: () => setOpen(true), close: () => setOpen(false) };
}

/**
 * A panel beside a list. On phones there is no room beside it, so the panel is a sheet that opens
 * over the list when a row is tapped, instead of sitting unseen below it.
 */
export function SidePanel({
  sheet,
  title,
  children,
}: {
  sheet: ReturnType<typeof useSheet>;
  /** Names the sheet for screen readers, e.g. the customer's name. */
  title: string;
  children: ReactNode;
}) {
  const phone = usePhone();
  if (!phone) return <div className="contents phone:hidden">{children}</div>;
  return (
    <Modal open={sheet.isOpen} onClose={sheet.close} title={title} header="close" padding="none">
      <div className="sheet-body">{children}</div>
    </Modal>
  );
}
