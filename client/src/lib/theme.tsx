// Тема оформления: светлая, тёмная или как в системе. Выбор хранится в браузере.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

export type ThemePref = 'light' | 'dark' | 'system';
const KEY = 'tokmok-theme';
const media = () => window.matchMedia('(prefers-color-scheme: dark)');

function readPref(): ThemePref {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'system';
  } catch {
    return 'system';
  }
}

function apply(dark: boolean) {
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#000000' : '#eef0f3');
}

interface ThemeState {
  pref: ThemePref;
  dark: boolean;
  /** Меняет тему; origin — точка, откуда раскрывается новая тема (кнопка). */
  setPref: (p: ThemePref, origin?: { x: number; y: number }) => void;
}

const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [pref, setPrefState] = useState<ThemePref>(readPref);
  const [systemDark, setSystemDark] = useState(() => media().matches);
  const dark = pref === 'dark' || (pref === 'system' && systemDark);

  useEffect(() => {
    const m = media();
    const on = () => setSystemDark(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);

  useEffect(() => apply(dark), [dark]);

  const setPref = useCallback(
    (p: ThemePref, origin?: { x: number; y: number }) => {
      try {
        localStorage.setItem(KEY, p);
      } catch {
        /* приватный режим — тема просто не запомнится */
      }
      const nextDark = p === 'dark' || (p === 'system' && media().matches);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
      if (nextDark === dark || reduce || !doc.startViewTransition) {
        setPrefState(p);
        return;
      }
      // Круговое раскрытие новой темы от кнопки.
      const x = origin?.x ?? window.innerWidth - 40;
      const y = origin?.y ?? 32;
      const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      const t = doc.startViewTransition(() => {
        flushSync(() => setPrefState(p));
        apply(nextDark);
      });
      t.ready
        .then(() => {
          document.documentElement.animate(
            { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
            { duration: 650, easing: 'cubic-bezier(0.76, 0, 0.24, 1)', pseudoElement: '::view-transition-new(root)' },
          );
        })
        .catch(() => {});
    },
    [dark],
  );

  const value = useMemo(() => ({ pref, dark, setPref }), [pref, dark, setPref]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeState {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme вне ThemeProvider');
  return ctx;
}
