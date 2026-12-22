import { Illustration } from '@/components/ui/Illustration';
import { LowStockCardView } from './LowStockCardView';

/**
 * 03-overview: low stock alert with the add-to-cart illustration in the bottom-right corner,
 * inset 20px and 16px so the card's 44px corner no longer clips the cart and the frame.
 * The illustration is read on the server; the counts follow the session (LowStockCardView).
 */
export function LowStockCard({ className }: { className?: string }) {
  return (
    <LowStockCardView
      className={className}
      illustration={
        <Illustration
          name="add-to-cart"
          height={117}
          className="pointer-events-none absolute right-5 bottom-4"
        />
      }
    />
  );
}
