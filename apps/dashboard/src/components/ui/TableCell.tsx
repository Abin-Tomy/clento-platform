import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export interface TableCellProductProps {
  title: string;
  subtitle?: string;
  /** Path under /public, e.g. /mock/products/floor-cleaner.jpg. */
  imageSrc?: string;
  /** Makes the title a link (e.g. to the item's edit page). Only the title is the link. */
  href?: string;
}

/** Thumbnail (46px, rounded) + title + subtitle, for a table's first column. */
function Product({ title, subtitle, imageSrc, href }: TableCellProductProps) {
  return (
    <span className="flex items-center gap-3">
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt=""
          width={46}
          height={46}
          // A photo picked in this session only exists in this tab: no optimiser for it.
          unoptimized={imageSrc.startsWith('blob:')}
          className="size-[46px] shrink-0 rounded-[14px] object-cover"
        />
      ) : (
        <span aria-hidden className="size-[46px] shrink-0 rounded-[14px] bg-mist" />
      )}
      <span className="flex min-w-0 flex-col">
        {href ? (
          <Link
            href={href}
            className={cn(
              'truncate rounded-sm font-semibold text-ink hover:underline hover:underline-offset-2',
              FOCUS_RING,
            )}
          >
            {title}
          </Link>
        ) : (
          <span className="truncate font-semibold text-ink">{title}</span>
        )}
        {subtitle && <span className="truncate text-[11px] text-muted">{subtitle}</span>}
      </span>
    </span>
  );
}

/** Cell helpers for DataTable. */
export const TableCell = { Product };
