'use client';

import { useEffect, useId, useRef, useState, type DragEvent, type ReactNode } from 'react';
import Image from 'next/image';
import { Plus, Star, X } from '@phosphor-icons/react/ssr';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { FOCUS_RING } from '@/lib/ui';

/** One image in the list: a saved photo (a path) or a file picked in this session (blob: URL). */
export interface MediaItem {
  id: string;
  /** Image URL: a path under public/ or a blob: URL from URL.createObjectURL. */
  src: string;
  /** File name, used in labels ("Remove floor-cleaner.jpg"). */
  name: string;
  /** True when src is an object URL this uploader must revoke: picked here and not saved. */
  local?: boolean;
}

export interface MediaUploaderProps {
  /** Group label, e.g. "Media". */
  label: string;
  items: MediaItem[];
  onChange: (items: MediaItem[]) => void;
  /** Text under the uploader. */
  hint?: string;
  /** Artwork in the drop area, e.g. an Illustration rendered by the server page. */
  illustration?: ReactNode;
  /** Marker on the first image. */
  coverLabel?: string;
  maxFiles?: number;
  maxBytes?: number;
}

const ACCEPT = ['image/jpeg', 'image/png', 'image/webp'];
const MB = 1024 * 1024;
/** 10-product-edit shows clean tiles: image buttons appear on hover and on keyboard focus. */
const REVEAL =
  'opacity-0 group-hover:opacity-100 focus-visible:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100';

/**
 * Image picker (10-product-edit): the first image is large with a cover marker, the rest are
 * thumbnails, then an add tile and a drop area. Click, keyboard (Upload and the add tile are
 * buttons, so Enter and Space open the file chooser) and drag and drop. Nothing is uploaded:
 * picked files are previewed with object URLs, which are revoked on removal and on unmount.
 */
export function MediaUploader({
  label,
  items,
  onChange,
  hint,
  illustration,
  coverLabel = 'Main',
  maxFiles = 8,
  maxBytes = 5 * MB,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const labelId = useId();
  const hintId = useId();

  // Revoke whatever object URLs are still shown when the uploader goes away.
  const current = useRef(items);
  useEffect(() => {
    current.current = items;
  }, [items]);
  useEffect(
    () => () => {
      for (const item of current.current) if (item.local) URL.revokeObjectURL(item.src);
    },
    [],
  );

  const openChooser = () => inputRef.current?.click();

  function addFiles(files: File[]) {
    const problems: string[] = [];
    const added: MediaItem[] = [];
    let room = maxFiles - items.length;
    for (const file of files) {
      if (!ACCEPT.includes(file.type)) {
        problems.push(`${file.name} is not a JPEG, PNG or WebP image.`);
      } else if (file.size > maxBytes) {
        problems.push(`${file.name} is over ${maxBytes / MB} MB.`);
      } else if (room <= 0) {
        problems.push(`${file.name} was not added: ${maxFiles} images at most.`);
      } else {
        room -= 1;
        added.push({
          id: `${file.name}-${file.size}-${file.lastModified}-${items.length + added.length}`,
          src: URL.createObjectURL(file),
          name: file.name,
          local: true,
        });
      }
    }
    setErrors(problems);
    if (added.length) onChange([...items, ...added]);
  }

  function remove(index: number) {
    const item = items[index];
    if (item.local) URL.revokeObjectURL(item.src);
    const next = items.filter((_, i) => i !== index);
    onChange(next);
    setErrors([]);
    // Focus the image now in this place, else the one before, else the Upload button.
    requestAnimationFrame(() => {
      const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[data-remove]');
      const target = buttons?.[Math.min(index, (buttons?.length ?? 0) - 1)];
      (target ?? rootRef.current?.querySelector<HTMLButtonElement>('[data-upload]'))?.focus();
    });
  }

  function makeCover(index: number) {
    const next = [items[index], ...items.filter((_, i) => i !== index)];
    onChange(next);
    requestAnimationFrame(() =>
      listRef.current?.querySelector<HTMLButtonElement>('[data-remove]')?.focus(),
    );
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    addFiles([...event.dataTransfer.files]);
  }

  const full = items.length >= maxFiles;
  const [cover, ...rest] = items;

  return (
    <div
      ref={rootRef}
      role="group"
      aria-labelledby={labelId}
      aria-describedby={hint ? hintId : undefined}
    >
      <p id={labelId} className="mb-1.5 text-xs font-semibold text-ink">
        {label}
      </p>
      {/* Wraps when the cover, thumbnails and the drop area's 180px minimum do not fit on one line:
          the drop area then takes its own full-width line instead of spilling out of the card. */}
      <div className="flex flex-wrap items-start gap-[13px]">
        <ul
          ref={listRef}
          className="contents"
          aria-label={`${label}, ${items.length} of ${maxFiles}`}
        >
          {cover && (
            <li className="group relative size-32 shrink-0">
              <Thumb item={cover} size={128} className="rounded-[24px]" eager />
              <span className="absolute top-2.5 left-2.5 flex h-6 items-center gap-1.5 rounded-full bg-ink px-2.5 text-[12px] font-semibold text-on-ink">
                <span aria-hidden className="size-1.5 rounded-full bg-on-ink" />
                {coverLabel}
              </span>
              <RemoveButton name={cover.name} onClick={() => remove(0)} />
            </li>
          )}
          {(rest.length > 0 || !full) && (
            // Phones: with no photo yet the area below is the one button, across the whole card.
            <li className={cn('shrink-0', !cover && 'phone:hidden')}>
              <ul className="grid grid-cols-[56px_56px] gap-x-[10px] gap-y-6">
                {rest.map((item, i) => (
                  <li key={item.id} className="group relative size-14">
                    <Thumb item={item} size={56} className="rounded-[18px]" />
                    <RemoveButton name={item.name} onClick={() => remove(i + 1)} small />
                    <button
                      type="button"
                      onClick={() => makeCover(i + 1)}
                      aria-label={`Make ${item.name} the main photo`}
                      title="Make main photo"
                      className={cn(
                        'absolute -bottom-1.5 -left-1.5 grid size-5 place-items-center rounded-full bg-surface text-ink hover:bg-frost touch:after:absolute touch:after:-inset-2.5',
                        REVEAL,
                        FOCUS_RING,
                      )}
                    >
                      <Star size={11} weight="fill" aria-hidden />
                    </button>
                  </li>
                ))}
                {!full && (
                  <li>
                    <button
                      type="button"
                      onClick={openChooser}
                      aria-label={`Add images to ${label}`}
                      className={cn(
                        'grid size-14 place-items-center rounded-[18px] border border-dashed border-sky text-muted hover:bg-frost-soft',
                        FOCUS_RING,
                      )}
                    >
                      <Plus size={20} weight="bold" aria-hidden />
                    </button>
                  </li>
                )}
              </ul>
            </li>
          )}
        </ul>

        {/* A click on the empty part of the area also opens the chooser; keyboard users have the
            Upload button. */}
        <div
          onClick={(event) => {
            if (event.target === event.currentTarget && !full) openChooser();
          }}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'flex min-h-[148px] min-w-[180px] flex-1 flex-col items-center justify-end rounded-[20px] border border-dashed border-sky px-3 pb-2.5 text-center touch:pt-3',
            dragging ? 'bg-frost' : 'bg-frost-soft',
          )}
        >
          {illustration && (
            <span aria-hidden className="pointer-events-none mb-0.5 block h-[52px] w-[80px]">
              {illustration}
            </span>
          )}
          <p className="pointer-events-none text-[13px] font-semibold text-ink">
            {/* Nothing to drag on a touch screen. */}
            <span className="touch:hidden">Drop images here</span>
            <span className="hidden touch:inline">Add photos</span>
          </p>
          <p className="pointer-events-none mt-0.5 text-[11px] text-muted">
            PNG, JPG or WebP, up to {maxBytes / MB} MB
          </p>
          <div className="mt-1.5 flex items-center gap-1">
            <Button data-upload size="sm" onClick={openChooser} disabled={full}>
              Upload
            </Button>
          </div>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT.join(',')}
        hidden
        onChange={(event) => {
          addFiles([...(event.target.files ?? [])]);
          // Allow picking the same file again after removing it.
          event.target.value = '';
        }}
      />

      <div aria-live="polite" className="mt-2 empty:hidden">
        {errors.map((message) => (
          <p key={message} className="text-[11px] text-status-red">
            {message}
          </p>
        ))}
      </div>
      {hint && (
        <p id={hintId} className="mt-[13px] text-[11px] leading-3 text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function Thumb({
  item,
  size,
  className,
  eager = false,
}: {
  item: MediaItem;
  size: number;
  className: string;
  /** The cover is often the largest image in view, so it loads without waiting. */
  eager?: boolean;
}) {
  return (
    <Image
      src={item.src}
      alt={item.name}
      width={size}
      height={size}
      // Object URLs only exist in this tab, so the image optimiser cannot fetch them.
      unoptimized={item.src.startsWith('blob:')}
      loading={eager ? 'eager' : undefined}
      className={cn('size-full object-cover', className)}
    />
  );
}

function RemoveButton({
  name,
  onClick,
  small = false,
}: {
  name: string;
  onClick: () => void;
  small?: boolean;
}) {
  return (
    <button
      type="button"
      data-remove
      onClick={onClick}
      aria-label={`Remove ${name}`}
      className={cn(
        'absolute grid place-items-center rounded-full bg-surface text-ink hover:bg-status-red-bg hover:text-status-red',
        small ? '-top-1.5 -right-1.5 size-5' : 'top-2.5 right-2.5 size-6',
        'touch:after:absolute touch:after:-inset-2.5',
        REVEAL,
        FOCUS_RING,
      )}
    >
      <X size={small ? 10 : 12} weight="bold" aria-hidden />
    </button>
  );
}
