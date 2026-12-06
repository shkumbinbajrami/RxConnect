'use client';

import { useEffect, useRef, useState } from 'react';
import { BrowserQRCodeReader, type IScannerControls } from '@zxing/browser';
import { Button } from '@/components/ui/button';
import { Feedback } from '@/components/molecules/feedback';

export function QrScanner({ onScan, onClose }: { onScan: (token: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const callback = useRef(onScan);
  const [error, setError] = useState('');
  useEffect(() => { callback.current = onScan; }, [onScan]);
  useEffect(() => {
    let stopped = false;
    let controls: IScannerControls | undefined;
    const reader = new BrowserQRCodeReader();
    if (video.current) void reader.decodeFromVideoDevice(undefined, video.current, (result, _error, scanner) => {
      if (result && !stopped) { stopped = true; scanner.stop(); callback.current(result.getText()); }
    }).then((scanner) => { controls = scanner; if (stopped) scanner.stop(); }).catch((cause: unknown) => { if (!stopped) setError(cause instanceof Error ? cause.message : 'Could not start camera.'); });
    return () => { stopped = true; controls?.stop(); };
  }, []);
  return <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/30 p-4">
    <div><p className="font-medium text-slate-900">Scan the patient’s QR code</p><p className="text-sm text-slate-600">Hold the QR code on the patient’s phone steady inside the frame. It’s read automatically.</p></div>
    <div className="relative w-full max-w-md overflow-hidden rounded-xl bg-slate-900">
      <video ref={video} className="aspect-video w-full object-cover" muted playsInline />
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true"><div className="size-40 rounded-2xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]" /></div>
    </div>
    {error && <Feedback message={`${error} Allow camera access in your browser settings, or type the code instead.`} />}
    <Button type="button" variant="outline" onClick={onClose}>Close camera</Button>
  </div>;
}
