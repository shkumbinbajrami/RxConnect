'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, X } from 'lucide-react';

type Tone = 'success' | 'error';
type Toast = { id: number; title: string; description?: string; tone: Tone };
type Notify = (title: string, options?: { description?: string; tone?: Tone }) => void;

const ToastContext = createContext<Notify | null>(null);

/** Shows short, non-blocking confirmations after an action (saved, issued, dispensed…). */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)), []);
  const notify = useCallback<Notify>((title, options) => {
    const id = ++nextId.current;
    const tone = options?.tone ?? 'success';
    setToasts((current) => [...current.slice(-3), { id, title, description: options?.description, tone }]);
    window.setTimeout(() => dismiss(id), tone === 'error' ? 7000 : 4500);
  }, [dismiss]);

  const value = useMemo(() => notify, [notify]);

  return <ToastContext.Provider value={value}>
    {children}
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-0 sm:items-end sm:p-6">
      {toasts.map((toast) => {
        const Icon = toast.tone === 'success' ? CircleCheck : CircleAlert;
        return <div
          key={toast.id}
          role={toast.tone === 'error' ? 'alert' : 'status'}
          className="pointer-events-auto flex w-full max-w-sm animate-in items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-lg shadow-slate-900/10 fade-in slide-in-from-bottom-2"
        >
          <Icon className={`mt-0.5 size-5 shrink-0 ${toast.tone === 'success' ? 'text-emerald-600' : 'text-red-600'}`} />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900">{toast.title}</p>
            {toast.description && <p className="mt-0.5 text-sm text-slate-600">{toast.description}</p>}
          </div>
          <button type="button" onClick={() => dismiss(toast.id)} className="-m-1 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Dismiss notification">
            <X className="size-4" />
          </button>
        </div>;
      })}
    </div>
  </ToastContext.Provider>;
}

export function useToast() {
  const notify = useContext(ToastContext);
  if (!notify) throw new Error('useToast must be used within ToastProvider.');
  return notify;
}
