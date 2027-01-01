'use client';

import { Plus } from '@phosphor-icons/react/ssr';
import { useCanOpen } from '@/components/session/PageLink';
import { Button } from '@/components/ui/Button';

/** Add customer, for the roles that may. */
export function AddCustomerButton() {
  const canOpen = useCanOpen();
  if (!canOpen('/customers/new')) return null;
  return (
    <Button href="/customers/new">
      <Plus size={16} weight="bold" aria-hidden />
      Add customer
    </Button>
  );
}
