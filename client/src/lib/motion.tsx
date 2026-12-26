// Анимации: появление при прокрутке и «бегущие» цифры. Учитывают системную настройку «меньше движения».
import { createElement, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** true, как только элемент хоть раз попал в область видимости. */
export function useInView<T extends Element>(ref: RefObject<T | null>, rootMargin = '0px 0px -8% 0px'): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, seen]);
  return seen;
}

/** Блок, который плавно поднимается и проявляется, когда до него доходит прокрутка. */
export function Reveal({
  as = 'div',
  delay = 0,
  className,
  style,
  children,
  ...rest
}: {
  as?: 'div' | 'section' | 'li' | 'article' | 'aside';
  delay?: number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  [data: `data-${string}`]: string | undefined;
}) {
  const ref = useRef<HTMLElement>(null);
  const shown = useInView(ref);
  return createElement(
    as,
    {
      ref,
      className: [
        'transition-[opacity,translate] duration-[1000ms] ease-out-expo motion-reduce:transition-none',
        shown ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8',
        className,
      ]
        .filter(Boolean)
        .join(' '),
      style: { transitionDelay: `${delay}ms`, ...style },
      ...rest,
    },
    children,
  );
}

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Число «добегает» до значения при первом показе и при каждом изменении.
 * Итоговое значение сразу доступно экранным читалкам (и тестам) — анимируется только видимая копия.
 */
export function CountUp({
  value,
  format = (n) => String(Math.round(n)),
  duration = 1600,
  delay = 0,
  className,
}: {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, '0px');
  const [shown, setShown] = useState(() => (prefersReducedMotion() ? value : 0));
  const from = useRef(shown);

  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion()) {
      setShown(value);
      from.current = value;
      return;
    }
    const start = from.current;
    let raf = 0;
    let t0 = 0;
    const timer = window.setTimeout(() => {
      const step = (now: number) => {
        if (!t0) t0 = now;
        const k = easeOutExpo(Math.min(1, (now - t0) / duration));
        const v = start + (value - start) * k;
        setShown(v);
        from.current = v;
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    }, delay);
    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [inView, value, duration, delay]);

  const decimals = Number.isInteger(value) ? 0 : 2;
  const visible = shown === value ? value : Number(shown.toFixed(decimals));
  return (
    <span ref={ref} className={className}>
      <span className="sr-only">{format(value)}</span>
      <span aria-hidden className="tabular">
        {format(visible)}
      </span>
    </span>
  );
}
