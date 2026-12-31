import Link from 'next/link';
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import type { Icon } from '@phosphor-icons/react';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'accent';
export type ButtonSize = 'lg' | 'md' | 'sm';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-ink text-on-ink hover:bg-ink-hover',
  secondary: 'bg-mist text-ink hover:bg-mist-strong',
  ghost: 'text-ink hover:bg-mist',
  accent: 'bg-sky text-black hover:bg-sky-soft',
};

const SIZES: Record<ButtonSize, string> = {
  // lg: the 56px login button (20-login).
  lg: 'h-14 px-6 text-[16px]',
  md: 'h-[38px] touch:h-11 px-[18px]',
  sm: 'h-8 touch:h-10 px-3.5',
};

const BASE =
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-[13px] font-semibold whitespace-nowrap transition-[background-color,color,transform] duration-150 active:scale-[0.97] disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100 select-none disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40';

interface CommonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Leading Phosphor icon, rendered duotone at 16px. */
  icon?: Icon;
  /** Shows a spinner, disables the button and sets aria-busy. */
  loading?: boolean;
  children: ReactNode;
  className?: string;
}

export type ButtonAsButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className'> & {
    href?: undefined;
    ref?: Ref<HTMLButtonElement>;
  };

export type ButtonAsLinkProps = CommonProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children' | 'className' | 'href'> & {
    href: string;
    /** Links cannot be disabled natively: this sets aria-disabled and removes it from the tab order. */
    disabled?: boolean;
  };

export type ButtonProps = ButtonAsButtonProps | ButtonAsLinkProps;

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-block size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-[spin_1.6s_linear_infinite]',
        className,
      )}
    />
  );
}

function Content({ icon: IconComponent, loading, children }: Omit<CommonProps, 'className'>) {
  return (
    <>
      {loading ? (
        <Spinner />
      ) : (
        IconComponent && <IconComponent size={16} weight="duotone" aria-hidden />
      )}
      {children}
    </>
  );
}

type LinkRest = Omit<ButtonAsLinkProps, keyof CommonProps>;
type NativeRest = Omit<ButtonAsButtonProps, keyof CommonProps>;

/** Pill button. Renders a Next.js Link when `href` is given. */
export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  children,
  className,
  ...rest
}: ButtonProps) {
  const classes = cn(BASE, VARIANTS[variant], SIZES[size], FOCUS_RING, className);
  const content = (
    <Content icon={icon} loading={loading}>
      {children}
    </Content>
  );

  if (rest.href !== undefined) {
    const { href, disabled, tabIndex, ...anchorProps } = rest as LinkRest;
    const inactive = disabled || loading;
    return (
      <Link
        href={href}
        {...anchorProps}
        aria-disabled={inactive || undefined}
        aria-busy={loading || undefined}
        tabIndex={inactive ? -1 : tabIndex}
        className={classes}
      >
        {content}
      </Link>
    );
  }

  const { type = 'button', disabled, ...buttonProps } = rest as NativeRest;
  return (
    <button
      type={type}
      {...buttonProps}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={classes}
    >
      {content}
    </button>
  );
}

export type IconButtonVariant = 'mist' | 'ink' | 'ghost' | 'ghost-dark';

const ICON_VARIANTS: Record<IconButtonVariant, string> = {
  mist: 'bg-mist text-ink hover:bg-mist-strong',
  ink: 'bg-ink text-on-ink hover:bg-ink-hover',
  // No fill on light surfaces (18-settings row menus).
  ghost: 'text-ink hover:bg-mist',
  // No fill, for use on dark surfaces (e.g. the password toggle on the login panel).
  'ghost-dark': 'text-white/60 hover:bg-white/10 hover:text-white',
};

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'aria-label'
> {
  icon: Icon;
  /** Required: an icon-only button has no visible text. */
  'aria-label': string;
  variant?: IconButtonVariant;
  /** md 40px, sm 32px (lg is treated as md). */
  size?: ButtonSize;
  /** Icon weight. Defaults to duotone; use bold for caret, plus, check, x and dots. */
  weight?: 'duotone' | 'bold' | 'fill';
}

export function IconButton({
  icon: IconComponent,
  variant = 'mist',
  size = 'md',
  weight = 'duotone',
  type = 'button',
  className,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      {...rest}
      className={cn(
        'inline-grid shrink-0 place-items-center rounded-full transition-[background-color,color,transform] duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 motion-reduce:transition-none motion-reduce:active:scale-100',
        size === 'sm' ? 'size-8' : 'size-10',
        'touch:size-11',
        ICON_VARIANTS[variant],
        FOCUS_RING,
        className,
      )}
    >
      <IconComponent size={size === 'sm' ? 16 : 18} weight={weight} aria-hidden />
    </button>
  );
}
