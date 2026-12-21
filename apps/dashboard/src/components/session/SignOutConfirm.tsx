'use client';

import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useSignOut } from './AccountProvider';

/**
 * The rail's sign-out buttons ask first. Returns the function to call from the button and the
 * dialog to render next to it: Cancel (or Escape) keeps the session, Sign out ends it.
 */
export function useConfirmSignOut(): [ask: () => void, dialog: ReactNode] {
  const signOut = useSignOut();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const dialog = (
    <Modal
      open={open}
      onClose={() => {
        if (!leaving) setOpen(false);
      }}
      title="Sign out?"
      description="Are you sure you want to sign out of the dashboard?"
      maxWidth={400}
      footer={
        <>
          <Button variant="secondary" autoFocus onClick={() => setOpen(false)} disabled={leaving}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={leaving}
            onClick={() => {
              setLeaving(true);
              signOut();
            }}
          >
            Sign out
          </Button>
        </>
      }
    />
  );
  return [() => setOpen(true), dialog];
}
