import type { ChipVariant } from '@/components/ui/Chip';
import type { DiscountStatus } from '@/types/discount';

export const DISCOUNT_CHIP: Record<DiscountStatus, { label: string; variant: ChipVariant }> = {
  active: { label: 'Active', variant: 'success' },
  scheduled: { label: 'Scheduled', variant: 'accent' },
  expired: { label: 'Expired', variant: 'neutral' },
  off: { label: 'Off', variant: 'neutral' },
};
