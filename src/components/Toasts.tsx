import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import clsx from 'clsx';
import { ApiError } from '../api/client';

type Kind = 'success' | 'error' | 'info';
interface Toast { id: number; kind: Kind; message: string }

interface ToastValue {
  success: (message: string) => void;
  info: (message: string) => void;
  /** Shows the API's error.message (403 → "You do not have access"). */
  error: (err: unknown) => void;
}

const ToastContext = createContext<ToastValue | null>(null);

export function errorMessage(err: unknown) {
  if (err instanceof ApiError) {
    if (err.status === 403) return 'You do not have access';
    return err.message || `Request failed (${err.status})`;
  }
  if (err instanceof TypeError) return 'Cannot reach the server. Check your connection.';
  return err instanceof Error ? err.message : String(err);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const push = useCallback(
    (kind: Kind, message: string) => {
      const id = nextId.current++;
      setToasts((t) => [...t.slice(-4), { id, kind, message }]);
      setTimeout(() => dismiss(id), kind === 'error' ? 7000 : 4000);
    },
    [dismiss],
  );

  const value = useMemo<ToastValue>(
    () => ({
      success: (m) => push('success', m),
      info: (m) => push('info', m),
      error: (e) => {
        // 401 is handled by the client (redirect to /login), avoid a noisy toast.
        if (e instanceof ApiError && e.status === 401) return;
        push('error', errorMessage(e));
      },
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={clsx('toast', `toast-${t.kind}`)} onClick={() => dismiss(t.id)}>
            <span className="toast-icon" aria-hidden>
              {t.kind === 'success' ? '✓' : t.kind === 'error' ? '!' : 'i'}
            </span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
