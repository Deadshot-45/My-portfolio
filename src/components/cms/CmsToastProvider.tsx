'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export type ToastVariant = 'success' | 'error';

export interface CmsToast {
  id: string;
  variant: ToastVariant;
  message: string;
}

interface CmsToastContextValue {
  success: (message: string) => void;
  error: (message: string) => void;
  dismiss: (id: string) => void;
}

const CmsToastContext = createContext<CmsToastContextValue | null>(null);

const AUTO_DISMISS_MS = 4500;

export function CmsToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<CmsToast[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (variant: ToastVariant, message: string) => {
      const trimmed = message.trim();
      if (!trimmed) return;
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      setToasts((prev) => [...prev.slice(-3), { id, variant, message: trimmed }]);

      const timer = setTimeout(() => {
        dismiss(id);
      }, AUTO_DISMISS_MS);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (toasts.length === 0) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const latest = toasts[toasts.length - 1];
        if (latest) dismiss(latest.id);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toasts, dismiss]);

  const value = useMemo<CmsToastContextValue>(
    () => ({
      success: (message: string) => pushToast('success', message),
      error: (message: string) => pushToast('error', message),
      dismiss,
    }),
    [pushToast, dismiss]
  );

  return (
    <CmsToastContext.Provider value={value}>
      {children}
      <div
        className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
        aria-label="Notifications"
      >
        {toasts.map((toast) => {
          const isSuccess = toast.variant === 'success';
          return (
            <div
              key={toast.id}
              role={isSuccess ? 'status' : 'alert'}
              aria-live={isSuccess ? 'polite' : 'assertive'}
              className={`pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3 shadow-lg shadow-black/40 transition-all duration-200 motion-reduce:transition-none bg-[#121316] ${
                isSuccess
                  ? 'border-emerald-500/35 text-zinc-100'
                  : 'border-rose-500/40 text-zinc-100'
              }`}
            >
              {isSuccess ? (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <AlertCircle
                  className="h-4 w-4 shrink-0 mt-0.5 text-rose-400"
                  aria-hidden="true"
                />
              )}
              <p className="flex-1 text-sm leading-snug text-zinc-100">
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                className="shrink-0 rounded p-1 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </CmsToastContext.Provider>
  );
}

export function useCmsToast(): CmsToastContextValue {
  const ctx = useContext(CmsToastContext);
  if (!ctx) {
    return {
      success: () => {},
      error: () => {},
      dismiss: () => {},
    };
  }
  return ctx;
}
