import { MagnifyingGlass } from '@phosphor-icons/react/ssr';
import { Input, type InputProps } from './Input';

export interface SearchInputProps extends Omit<InputProps, 'prefixIcon' | 'type'> {
  /** Show the "Ctrl K" key chip at the right. */
  shortcut?: boolean;
}

export function SearchInput({ shortcut = false, className, ...rest }: SearchInputProps) {
  return (
    <Input
      type="search"
      prefixIcon={MagnifyingGlass}
      suffix={
        shortcut ? (
          <kbd className="-mr-1.5 shrink-0 rounded-full bg-pale px-2 font-sans text-[11px] leading-[22px] font-semibold text-violet-ink">
            Ctrl K
          </kbd>
        ) : undefined
      }
      className={className}
      {...rest}
    />
  );
}
