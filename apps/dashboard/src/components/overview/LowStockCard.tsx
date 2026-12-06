import { Illustration } from '@/components/ui/Illustration';
import { LowStockCardView } from './LowStockCardView';

/**
 * 03-overview: low stock alert with the add-to-cart illustration cut off by the card edge.
 * The illustration is read on the server; the counts follow the session (LowStockCardView).
 */
export function LowStockCard() {
  return (
    <LowStockCardView
      illustration={
        <Illustration
          name="add-to-cart"
          height={117}
          className="pointer-events-none absolute right-0 bottom-0"
        />
      }
    />
  );
}
