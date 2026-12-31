import type { ChipVariant } from '@/components/ui/Chip';
import type { PurchaseStatus } from '@/types/vendor';

export const PURCHASE_CHIP: Record<PurchaseStatus, { label: string; variant: ChipVariant }> = {
  ordered: { label: 'Ordered', variant: 'neutral' },
  confirmed: { label: 'Confirmed', variant: 'accent' },
  'in-transit': { label: 'In transit', variant: 'warning' },
  received: { label: 'Received', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },
};
