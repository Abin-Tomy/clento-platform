'use client';

import { Moon, Sun } from '@phosphor-icons/react/ssr';
import { cn } from '@/lib/cn';
import { toggleTheme } from '@/lib/theme';
import { FOCUS_RING } from '@/lib/ui';

/*
 * Switches between the light and dark theme (src/lib/theme.ts). The new theme opens out from the
 * middle of the icon. Both icons and names are in the markup and CSS shows the right one, so the
 * server's HTML is already correct for either theme.
 */

/** Top bar: a round button beside the bell. Phones have ThemeToggleRow in the menu instead. */
export function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={(event) => toggleTheme(event.currentTarget)}
      className={cn(
        'grid size-10 place-items-center rounded-full bg-mist transition-[background-color,scale] duration-150 select-none hover:bg-mist-strong active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 phone:hidden',
        FOCUS_RING,
      )}
    >
      <Moon size={20} weight="duotone" aria-hidden className="dark:hidden" />
      <Sun size={20} weight="duotone" aria-hidden className="hidden dark:block" />
      <span className="sr-only dark:hidden">Switch to dark theme</span>
      <span className="sr-only hidden dark:block">Switch to light theme</span>
    </button>
  );
}

/** Phone menu: a row like the links around it. */
export function ThemeToggleRow({ iconSize }: { iconSize: number }) {
  return (
    <button
      type="button"
      onClick={(event) =>
        toggleTheme(event.currentTarget.querySelector('[data-theme-icon]') ?? event.currentTarget)
      }
      className="flex h-11 w-full items-center gap-3 rounded-full px-4 text-[15px] font-medium text-rail-text-open select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky active:bg-rail-surface-2"
    >
      <span data-theme-icon className="shrink-0">
        <Moon size={iconSize} weight="duotone" aria-hidden className="dark:hidden" />
        <Sun size={iconSize} weight="duotone" aria-hidden className="hidden dark:block" />
      </span>
      <span className="dark:hidden">Dark theme</span>
      <span className="hidden dark:block">Light theme</span>
    </button>
  );
}
