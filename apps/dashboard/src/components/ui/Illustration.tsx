import 'server-only';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cache } from 'react';
import { cn } from '@/lib/cn';

/** Files in public/illustrations (without .svg). A fixed list, so no path can be injected. */
export const ILLUSTRATIONS = [
  'add-to-cart',
  'clean-up',
  'completed-tasks',
  'empty',
  'image-upload',
  'secure-login',
] as const;
export type IllustrationName = (typeof ILLUSTRATIONS)[number];

/*
 * Reads the SVG at render time (build time for static pages) and returns its markup, ready
 * to inline. Strips the XML prolog and root id/data-name, and makes the root scale to its box.
 */
const loadSvg = cache(async (name: IllustrationName): Promise<string> => {
  if (!ILLUSTRATIONS.includes(name)) throw new Error(`Unknown illustration: ${name}`);
  const raw = await readFile(join(process.cwd(), 'public', 'illustrations', `${name}.svg`), 'utf8');
  return raw
    .replace(/<\?xml[^>]*\?>/, '')
    .replace(/<svg\b([^>]*)>/, (_match, attrs: string) => {
      const cleaned = attrs.replace(/\s(id|data-name|width|height|class)="[^"]*"/g, '').trim();
      return `<svg ${cleaned} width="100%" height="100%" aria-hidden="true" focusable="false">`;
    })
    .trim();
});

export interface IllustrationProps {
  name: IllustrationName;
  /** Height in px. Width follows the SVG's aspect ratio. */
  height: number;
  /** default uses .illus, login uses .illus-login (colours in globals.css). Applied via currentColor. */
  tone?: 'default' | 'login';
  className?: string;
}

/**
 * Inline SVG illustration (never an <img>, so currentColor picks up the tone).
 * Server component only: it reads from disk.
 */
export async function Illustration({
  name,
  height,
  tone = 'default',
  className,
}: IllustrationProps) {
  const svg = await loadSvg(name);
  const viewBox = /viewBox="([\d.\s-]+)"/.exec(svg)?.[1]?.split(/\s+/).map(Number);
  const ratio = viewBox && viewBox[3] ? viewBox[2] / viewBox[3] : 1.4;

  return (
    <span
      aria-hidden
      className={cn('inline-block shrink-0', tone === 'login' ? 'illus-login' : 'illus', className)}
      style={{ height, width: Math.round(height * ratio) }}
      // Trusted content: our own SVGs from public/illustrations (checked for scripts).
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
