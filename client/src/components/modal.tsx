import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, X } from 'lucide-react';
import { Button, cx } from './ui.tsx';

const EXIT_MS = 220;

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
}) {
  const panel = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  // Окно остаётся в DOM ещё на время анимации закрытия.
  const [mounted, setMounted] = useState(open);
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setClosing(false);
      return;
    }
    if (!mounted) return;
    setClosing(true);
    const t = setTimeout(() => {
      setMounted(false);
      setClosing(false);
    }, EXIT_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    setTimeout(() => {
      const first = panel.current?.querySelector<HTMLElement>('[autofocus], input, select, textarea, button:not([data-close])');
      first?.focus();
    }, 0);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      prev?.focus?.();
    };
  }, [open]);

  if (!mounted) return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="dialog" aria-modal="true">
      <div
        className={cx('absolute inset-0 bg-overlay backdrop-blur-[3px] transition-opacity duration-200', closing ? 'opacity-0' : 'animate-fade-in')}
        onClick={onClose}
        aria-hidden
      />
      <div
        ref={panel}
        className={cx(
          'relative flex max-h-[92dvh] w-full flex-col border border-line bg-surface shadow-pop transition-[opacity,translate,scale] duration-200',
          'rounded-t-md max-sm:animate-sheet-up sm:animate-scale-in sm:rounded-sm',
          closing && 'translate-y-4 scale-[0.98] opacity-0',
          size === 'sm' ? 'sm:max-w-md' : size === 'lg' ? 'sm:max-w-2xl' : 'sm:max-w-lg',
        )}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line-strong sm:hidden" aria-hidden />
        <div className="flex items-center justify-between gap-3 border-b border-line px-6 py-4">
          <h2 className="headline text-[17px] tracking-[0.06em] text-fg">{title}</h2>
          <button
            type="button"
            data-close
            onClick={onClose}
            className="group -mr-2 rounded-xs p-2 text-subtle transition-colors hover:bg-surface-3/70 hover:text-fg"
            aria-label="Закрыть"
          >
            <X className="size-5 transition-transform duration-500 ease-out-expo group-hover:rotate-90" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-col-reverse gap-2 border-t border-line px-6 py-4 sm:flex-row sm:justify-end">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = 'Удалить',
  onConfirm,
  onCancel,
  loading,
}: {
  open: boolean;
  title: string;
  text: ReactNode;
  confirmLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      size="sm"
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} disabled={loading}>
            Отмена
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex gap-4">
        <div className="relative flex size-10 shrink-0 items-center justify-center rounded-full border border-danger/30 bg-danger-soft text-danger">
          <AlertTriangle className="size-[18px]" />
        </div>
        <div className="pt-0.5 text-sm leading-relaxed text-muted">{text}</div>
      </div>
    </Modal>
  );
}
