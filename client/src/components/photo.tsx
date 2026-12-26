import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ImageOff, Maximize2, Package, X } from 'lucide-react';
import { cx } from './ui.tsx';

/** Миниатюра фото посылки; без фото или при ошибке загрузки — аккуратная заглушка. Фото проявляется плавно. */
export function PhotoThumb({ src, alt, className }: { src: string | null; alt: string; className?: string }) {
  // Состояние привязано к адресу: смена фото не требует сброса, а кэшированное фото не «зависнет» прозрачным.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const failed = !!src && failedSrc === src;
  const loaded = !!src && loadedSrc === src;
  if (!src || failed) {
    return (
      <div className={cx('flex items-center justify-center bg-surface-3 text-subtle', className)} title={failed ? 'Фото не загрузилось' : 'Нет фото'}>
        {failed ? <ImageOff className="size-[40%] max-h-6 max-w-6" /> : <Package className="size-[40%] max-h-6 max-w-6" strokeWidth={1.5} />}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onLoad={() => setLoadedSrc(src)}
      onError={() => setFailedSrc(src)}
      className={cx('bg-surface-3 object-cover transition-opacity duration-700', loaded ? 'opacity-100' : 'opacity-0', className)}
    />
  );
}

/** Большое фото в карточке с просмотром во весь экран. */
export function PhotoViewer({ src, alt, emptyAction, className }: { src: string | null; alt: string; emptyAction?: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false);
  // Состояние привязано к адресу: смена фото не требует сброса, а кэшированное фото не «зависнет» прозрачным.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const failed = !!src && failedSrc === src;
  const loaded = !!src && loadedSrc === src;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  if (!src || failed) {
    return (
      <div
        className={cx(
          'blueprint flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-xs border border-dashed border-line-strong bg-surface-2 text-center text-subtle',
          className,
        )}
      >
        {failed ? <ImageOff className="size-8" strokeWidth={1.5} /> : <Package className="size-8" strokeWidth={1.25} />}
        <p className="eyebrow text-[10px]">{failed ? 'Фото не загрузилось' : 'Фото пока нет'}</p>
        {emptyAction}
      </div>
    );
  }
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cx('group relative block w-full overflow-hidden rounded-xs bg-surface-3', className)}
        aria-label="Открыть фото крупно"
      >
        <img
          src={src}
          alt={alt}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
          className={cx(
            'aspect-[4/3] w-full object-cover transition-[scale,opacity] duration-[1.2s] ease-out-expo group-hover:scale-[1.04]',
            loaded ? 'opacity-100' : 'opacity-0',
          )}
        />
        <span className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        <span className="eyebrow absolute right-3 bottom-3 inline-flex items-center gap-2 rounded-xs bg-black/65 px-2.5 py-1.5 text-[10px] text-white backdrop-blur transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5">
          <Maximize2 className="size-3.5" /> Увеличить
        </span>
      </button>
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] flex animate-fade-in items-center justify-center bg-black/92 p-4 backdrop-blur-sm sm:p-10"
            role="dialog"
            aria-modal="true"
            aria-label="Фото посылки"
            onClick={() => setOpen(false)}
          >
            <img
              src={src}
              alt={alt}
              className="max-h-full max-w-full animate-scale-in rounded-xs object-contain shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="group absolute top-4 right-4 rounded-full border border-white/20 p-2.5 text-white transition-colors hover:bg-white hover:text-black"
              aria-label="Закрыть"
            >
              <X className="size-5 transition-transform duration-500 ease-out-expo group-hover:rotate-90" />
            </button>
            <p className="eyebrow absolute bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-white/50">Esc — закрыть</p>
          </div>,
          document.body,
        )}
    </>
  );
}
