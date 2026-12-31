'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';

const PROBLEMS: Record<string, string> = {
  NotAllowedError:
    'The browser may not use the camera. Allow it in the address bar, or type the barcode.',
  NotFoundError: 'No camera found on this device. Type the barcode or use a scanner.',
  NotReadableError: 'Another app is using the camera. Close it and try again.',
};

/**
 * Reads one barcode with the device's camera (back camera on a phone), then stops. The reading
 * library is loaded only when the camera is opened. Needs https or localhost, which browsers ask
 * for before they share a camera.
 */
export function CameraScanner({
  onScan,
  onClose,
}: {
  onScan: (text: string) => void;
  onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const done = useRef(onScan);
  useEffect(() => {
    done.current = onScan;
  }, [onScan]);

  useEffect(() => {
    let stop: (() => void) | null = null;
    let closed = false;
    void (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError');
        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        if (closed || !video.current) return;
        const controls = await new BrowserMultiFormatReader().decodeFromConstraints(
          { video: { facingMode: { ideal: 'environment' } } },
          video.current,
          (result, _error, active) => {
            if (!result || closed) return;
            closed = true;
            active.stop();
            done.current(result.getText());
          },
        );
        // Closed while the camera was starting.
        if (closed) return controls.stop();
        stop = () => controls.stop();
        setReady(true);
      } catch (error) {
        if (!closed)
          setProblem(
            PROBLEMS[(error as Error).name] ??
              'The camera did not start. Type the barcode or use a scanner.',
          );
      }
    })();
    return () => {
      closed = true;
      stop?.();
    };
  }, []);

  return (
    <div className="mt-3">
      {problem ? (
        <p role="alert" className="rounded-[18px] bg-mist px-4 py-3 text-xs leading-[18px]">
          {problem}
        </p>
      ) : (
        <div className="relative overflow-hidden rounded-[22px] bg-navy">
          <video
            ref={video}
            muted
            playsInline
            aria-label="Camera view"
            className="block aspect-[4/3] max-h-[320px] w-full object-cover"
          />
          <span
            aria-hidden
            className="absolute inset-x-[12%] top-1/2 h-[34%] -translate-y-1/2 rounded-[18px] border-2 border-sky"
          />
          <p
            role="status"
            className="absolute inset-x-0 bottom-0 bg-black/60 py-2 text-center text-xs text-white"
          >
            {ready ? 'Hold the barcode inside the frame' : 'Starting the camera…'}
          </p>
        </div>
      )}
      <Button variant="secondary" size="sm" className="mt-2.5" onClick={onClose}>
        Close camera
      </Button>
    </div>
  );
}
