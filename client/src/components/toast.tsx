import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { CheckCircle2, X, XCircle } from 'lucide-react';
import { cx } from './ui.tsx';

type Tone = 'success' | 'error';
interface ToastItem {
  id: number;
  tone: Tone;
  text: string;
  ms: number;
}

interface ToastApi {
  success: (text: string) => void;
  error: (text: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);
let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => setItems((l) => l.filter((t) => t.id !== id)), []);
  const push = useCallback(
    (tone: Tone, text: string) => {
      const id = nextId++;
      const ms = tone === 'error' ? 6000 : 3500;
      setItems((l) => [...l.slice(-3), { id, tone, text, ms }]);
      setTimeout(() => dismiss(id), ms);
    },
    [dismiss],
  );
  const api = useMemo<ToastApi>(() => ({ success: (t) => push('success', t), error: (t) => push('error', t) }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end"
        aria-live="polite"
        role="status"
      >
        {items.map((t) => (
          <div
            key={t.id}
            data-toast={t.tone}
            className="dark pointer-events-auto relative flex w-full max-w-sm animate-toast-in items-start gap-3 overflow-hidden rounded-xs border border-line bg-[#0b0c0e]/95 px-4 py-3.5 text-sm text-fg shadow-pop backdrop-blur"
          >
            {t.tone === 'success' ? (
              <CheckCircle2 className="mt-px size-[18px] shrink-0 text-success" />
            ) : (
              <XCircle className="mt-px size-[18px] shrink-0 text-danger" />
            )}
            <p className="flex-1 leading-snug">{t.text}</p>
            <button type="button" onClick={() => dismiss(t.id)} className="-mr-1 text-subtle transition-colors hover:text-fg" aria-label="Закрыть">
              <X className="size-4" />
            </button>
            <span
              className={cx('absolute bottom-0 left-0 h-[2px] w-full origin-left', t.tone === 'success' ? 'bg-success' : 'bg-danger')}
              style={{ animation: `timer ${t.ms}ms linear both` }}
              aria-hidden
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast вне ToastProvider');
  return ctx;
}
