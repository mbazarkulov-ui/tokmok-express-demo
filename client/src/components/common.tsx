import { Check, Copy, Monitor, Moon, Sun } from 'lucide-react';
import { useState, type MouseEvent } from 'react';
import { useTheme, type ThemePref } from '../lib/theme.tsx';
import { cx } from './ui.tsx';

/** Знак: коробка на траектории. Дуга прорисовывается при появлении. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="none" aria-hidden>
      <path
        d="M3.5 24.5C9 14 18 8.6 28 7.6"
        stroke="var(--accent)"
        strokeWidth="1.6"
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="1 1"
        style={{ animation: 'draw 1.4s var(--ease-out-expo) 0.2s both' }}
      />
      <circle cx="28" cy="7.6" r="2.2" fill="currentColor" style={{ animation: 'fade-in 0.4s ease-out 1.1s both' }} />
      <path d="M8.5 15.6 14 12.6l5.5 3v6L14 24.6l-5.5-3z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path d="M8.5 15.6 14 18.6l5.5-3M14 18.6v6" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5 text-fg', className)}>
      <LogoMark className="size-8 shrink-0" />
      {!compact && (
        <span className="flex items-center gap-2.5">
          <span className="font-display text-[17px] leading-none font-bold tracking-[0.2em]">TOKMOK</span>
          <span className="h-3.5 w-px bg-line-strong max-[379px]:hidden" aria-hidden />
          <span className="eyebrow text-[10px] tracking-[0.3em] text-fg/70 max-[379px]:hidden">Express</span>
        </span>
      )}
    </span>
  );
}

/** Быстрый переключатель светлой и тёмной темы; новая тема раскрывается кругом от кнопки. */
export function ThemeToggle({ className }: { className?: string }) {
  const { dark, setPref } = useTheme();
  const onClick = (e: MouseEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setPref(dark ? 'light' : 'dark', { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  };
  const label = dark ? 'Светлая тема' : 'Тёмная тема';
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      data-testid="theme-toggle"
      className={cx(
        'relative inline-flex size-9 items-center justify-center overflow-hidden rounded-xs text-muted transition-colors hover:bg-surface-3/70 hover:text-fg',
        className,
      )}
    >
      <Sun
        className={cx(
          'absolute size-[18px] transition-[rotate,scale,opacity] duration-500 ease-out-expo',
          dark ? 'scale-100 rotate-0 opacity-100' : 'scale-50 -rotate-90 opacity-0',
        )}
      />
      <Moon
        className={cx(
          'absolute size-[18px] transition-[rotate,scale,opacity] duration-500 ease-out-expo',
          dark ? 'scale-50 rotate-90 opacity-0' : 'scale-100 rotate-0 opacity-100',
        )}
      />
    </button>
  );
}

const THEME_OPTIONS: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Светлая', icon: Sun },
  { value: 'dark', label: 'Тёмная', icon: Moon },
  { value: 'system', label: 'Как в системе', icon: Monitor },
];

/** Выбор темы из трёх вариантов — для меню и настроек. */
export function ThemeChooser({ className }: { className?: string }) {
  const { pref, setPref } = useTheme();
  return (
    <div className={cx('grid grid-cols-3 gap-1.5', className)} role="radiogroup" aria-label="Тема оформления">
      {THEME_OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={pref === value}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setPref(value, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
          }}
          className={cx(
            'flex flex-col items-center gap-2 rounded-xs border px-2 py-3 transition-colors duration-300',
            pref === value ? 'border-fg bg-fg text-canvas' : 'border-line text-muted hover:border-line-strong hover:text-fg',
          )}
        >
          <Icon className="size-4" aria-hidden />
          <span className="eyebrow text-[9.5px] tracking-[0.14em]">{label}</span>
        </button>
      ))}
    </div>
  );
}

/**
 * Копирует текст в буфер обмена. Clipboard API есть только на «безопасных» адресах (https и localhost),
 * а с другого компьютера демо открывают по http://192.168.…, поэтому там — старый способ через выделение.
 */
async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      /* пробуем запасной способ */
    }
  }
  const active = document.activeElement as HTMLElement | null;
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  active?.focus();
  return ok;
}

export function CopyButton({ text, label = 'Скопировать', className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={async (e) => {
        e.stopPropagation();
        if (await copyText(text)) {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }
      }}
      className={cx('relative inline-flex size-7 items-center justify-center rounded-xs text-subtle transition-colors hover:bg-surface-3/70 hover:text-fg', className)}
    >
      <Copy className={cx('absolute size-3.5 transition-[scale,opacity] duration-300', done ? 'scale-50 opacity-0' : 'scale-100 opacity-100')} />
      <Check className={cx('absolute size-4 text-success transition-[scale,opacity] duration-300', done ? 'scale-100 opacity-100' : 'scale-50 opacity-0')} />
    </button>
  );
}
