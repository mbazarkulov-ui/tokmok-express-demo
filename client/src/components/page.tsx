import type { ReactNode } from 'react';
import { cx } from './ui.tsx';

/** Обёртка страницы: необязательный герой во всю ширину и контент в колонке. */
export function Page({ hero, children, narrow, className }: { hero?: ReactNode; children: ReactNode; narrow?: boolean; className?: string }) {
  return (
    <>
      {hero}
      <div className={cx('mx-auto w-full px-4 py-8 sm:px-6 lg:px-10 lg:py-12', narrow ? 'max-w-3xl' : 'max-w-[1400px]', className)}>{children}</div>
    </>
  );
}

/** Подвал в духе «мелкий шрифт прописными». */
export function Footer({ narrow }: { narrow?: boolean }) {
  return (
    <footer className="border-t border-line">
      <div
        className={cx(
          'mx-auto flex w-full flex-col gap-2 px-4 py-6 text-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-10',
          narrow ? 'max-w-3xl' : 'max-w-[1400px]',
        )}
      >
        <p className="eyebrow text-[10px]">TOKMOK EXPRESS © {new Date().getFullYear()} · демонстрационная версия</p>
        <p className="text-xs">WhatsApp, SMS, Telegram и интеграции со складом не подключены — уведомления только внутри системы.</p>
      </div>
    </footer>
  );
}
