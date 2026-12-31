'use client';

import { useRef, useState } from 'react';
import { FilePdf, X } from '@phosphor-icons/react/ssr';
import { FormSection } from '@/components/form/FormSection';
import { useSession } from '@/components/session/SessionProvider';
import { Button, IconButton } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { billError, fileSize } from '@/lib/data/purchaseRules';
import { formatDate } from '@/lib/format';
import { FOCUS_RING } from '@/lib/ui';

/**
 * Old bills of one vendor, added as PDF files by choosing or dropping them. TODO(api): upload
 * them to the files bucket. Until then a bill is an object URL that lives in this tab, which the
 * card says.
 */
export function VendorBills({
  vendorId,
  vendorName,
  today,
}: {
  vendorId: string;
  vendorName: string;
  today: string;
}) {
  const { changes, addBill, removeBill } = useSession();
  const bills = changes.bills.filter((b) => b.vendorId === vendorId);
  const input = useRef<HTMLInputElement>(null);
  const choose = useRef<HTMLButtonElement>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);

  function add(files: File[]) {
    const problems: string[] = [];
    files.forEach((file, i) => {
      const error = billError(file);
      const id = `${vendorId}-${file.name}-${file.size}-${file.lastModified}`;
      if (error) problems.push(error);
      else if (changes.bills.some((b) => b.id === id))
        problems.push(`${file.name} is already added.`);
      else if (files.findIndex((f) => f.name === file.name && f.size === file.size) === i)
        addBill({
          id,
          vendorId,
          fileName: file.name,
          size: file.size,
          addedOn: today,
          url: URL.createObjectURL(file),
        });
    });
    setErrors(problems);
  }

  return (
    <FormSection title="Old bills">
      {bills.length > 0 && (
        <ul className="-mt-2 mb-3">
          {bills.map((b) => (
            <li
              key={b.id}
              className="flex min-h-[51px] items-center gap-3 border-b border-line-soft py-1.5"
            >
              <FilePdf size={22} weight="duotone" aria-hidden className="shrink-0 text-link" />
              <div className="min-w-0 flex-1">
                <a
                  href={b.url}
                  target="_blank"
                  rel="noopener"
                  className={cn(
                    'touch-area block truncate rounded-sm text-[13px] leading-[18px] font-semibold hover:underline',
                    FOCUS_RING,
                  )}
                >
                  {b.fileName}
                  <span className="sr-only">, opens in a new tab</span>
                </a>
                <p className="text-[11px] text-muted">
                  {fileSize(b.size)} · added {formatDate(b.addedOn, 'day')}
                </p>
              </div>
              <IconButton
                icon={X}
                weight="bold"
                size="sm"
                variant="ghost"
                aria-label={`Remove ${b.fileName}`}
                onClick={() => {
                  URL.revokeObjectURL(b.url);
                  removeBill(b.id);
                  choose.current?.focus();
                }}
              />
            </li>
          ))}
        </ul>
      )}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          add([...event.dataTransfer.files]);
        }}
        className={cn(
          'flex flex-col items-center rounded-[20px] border border-dashed border-sky px-4 py-5 text-center',
          dragging ? 'bg-frost' : 'bg-frost-soft',
        )}
      >
        <FilePdf size={28} weight="duotone" aria-hidden className="text-link" />
        <p className="mt-1.5 text-[13px] font-semibold">
          <span className="touch:hidden">Drop PDF bills here</span>
          <span className="hidden touch:inline">Add PDF bills</span>
        </p>
        <p className="mt-0.5 text-[11px] text-muted">PDF, up to 10 MB each</p>
        <Button
          ref={choose}
          size="sm"
          className="mt-2.5"
          aria-label={`Choose PDF bills for ${vendorName}`}
          onClick={() => input.current?.click()}
        >
          Choose files
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        multiple
        accept="application/pdf,.pdf"
        hidden
        onChange={(event) => {
          add([...(event.target.files ?? [])]);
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
      <p className="mt-2 text-[11px] text-muted">
        Bills stay in this tab until file storage is connected. A reload clears them.
      </p>
    </FormSection>
  );
}
