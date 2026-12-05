import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Illustration } from '@/components/ui/Illustration';
import type { OverviewData } from '@/types/overview';

function names(items: Array<{ name: string }>): string {
  const [a, b] = items;
  return b ? `${a.name} and ${b.name} are` : `${a.name} is`;
}

/** 03-overview: low stock alert with the add-to-cart illustration cut off by the card edge. */
export function LowStockCard({ items }: { items: OverviewData['lowStock'] }) {
  if (items.length === 0) return null;
  const count = items.length;

  return (
    <Card
      as="section"
      aria-labelledby="low-stock-title"
      className="relative min-h-[189px] overflow-hidden pt-7 pl-[29px]"
    >
      <div className="relative z-10 max-w-[184px]">
        <h2
          id="low-stock-title"
          className="max-w-[165px] text-[15px] leading-[19px] font-semibold tracking-[-0.01em]"
        >
          {count} {count === 1 ? 'product is' : 'products are'} low on stock
        </h2>
        {/* The two lowest against their reorder level. */}
        <p className="mt-[6px] text-[11px] leading-[17px] text-muted">
          {names(items.slice(0, 2))} below reorder level.
        </p>
        <Button href="/purchase-orders" size="sm" className="mt-[14px]">
          Reorder now
        </Button>
      </div>
      <Illustration
        name="add-to-cart"
        height={117}
        className="pointer-events-none absolute right-0 bottom-0"
      />
    </Card>
  );
}
