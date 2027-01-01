import type { ChipVariant } from '@/components/ui/Chip';
import type { PurchaseStatus, VendorContractStatus } from '@/types/vendor';

export const PURCHASE_CHIP: Record<PurchaseStatus, { label: string; variant: ChipVariant }> = {
  ordered: { label: 'Ordered', variant: 'neutral' },
  confirmed: { label: 'Confirmed', variant: 'accent' },
  'in-transit': { label: 'In transit', variant: 'warning' },
  received: { label: 'Received', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },
};

export const VENDOR_CONTRACT_CHIP: Record<
  VendorContractStatus,
  { label: string; variant: ChipVariant }
> = {
  upcoming: { label: 'Starts later', variant: 'neutral' },
  active: { label: 'Active', variant: 'success' },
  ending: { label: 'Ending soon', variant: 'warning' },
  ended: { label: 'Ended', variant: 'neutral' },
};
