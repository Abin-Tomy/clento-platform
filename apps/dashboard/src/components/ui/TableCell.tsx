import Image from 'next/image';

export interface TableCellProductProps {
  title: string;
  subtitle?: string;
  /** Path under /public, e.g. /mock/products/floor-cleaner.jpg. */
  imageSrc?: string;
}

/** Thumbnail (46px, rounded) + title + subtitle, for a table's first column. */
function Product({ title, subtitle, imageSrc }: TableCellProductProps) {
  return (
    <span className="flex items-center gap-3">
      {imageSrc ? (
        <Image
          src={imageSrc}
          alt=""
          width={46}
          height={46}
          className="size-[46px] shrink-0 rounded-[14px] object-cover"
        />
      ) : (
        <span aria-hidden className="size-[46px] shrink-0 rounded-[14px] bg-mist" />
      )}
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-semibold text-ink">{title}</span>
        {subtitle && <span className="truncate text-[11px] text-muted">{subtitle}</span>}
      </span>
    </span>
  );
}

/** Cell helpers for DataTable. */
export const TableCell = { Product };
