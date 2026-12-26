// Кинематографичные тёмные сцены: звёздное небо, горизонт Земли с атмосферой и маршрут Китай → Кыргызстан.
// Всё нарисовано кодом (SVG/CSS), без сторонних фотографий.
import { useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { STATUSES, statusIndex, type StatusKey } from '../../../shared/statuses.ts';
import { STATUS_TONE } from './status.tsx';
import { cx } from './ui.tsx';

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STARS = (() => {
  const r = mulberry32(20261226);
  return Array.from({ length: 170 }, (_, i) => {
    const big = r() > 0.92;
    return {
      x: r() * 1600,
      y: r() * 900,
      r: big ? 1.1 + r() * 0.9 : 0.35 + r() * 0.7,
      o: 0.25 + r() * 0.75,
      twinkle: i % 7 === 0,
      delay: r() * 5,
    };
  });
})();

const safeId = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, '');

export function Stars({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className={cx('pointer-events-none absolute inset-0 size-full', className)} style={style} aria-hidden>
      {STARS.map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill="#fff"
          opacity={s.o}
          className={s.twinkle ? 'animate-twinkle' : undefined}
          style={s.twinkle ? { animationDelay: `${s.delay}s` } : undefined}
        />
      ))}
    </svg>
  );
}

/** Горизонт планеты с атмосферой и «восходом». */
export function Planet({ className }: { className?: string }) {
  const id = safeId(useId());
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" className={cx('pointer-events-none absolute inset-0 size-full', className)} aria-hidden>
      <defs>
        <radialGradient id={`${id}b`} cx="50%" cy="0%" r="70%">
          <stop offset="0" stopColor="#10305c" />
          <stop offset="0.28" stopColor="#061633" />
          <stop offset="0.7" stopColor="#01050d" />
          <stop offset="1" stopColor="#000" />
        </radialGradient>
        <linearGradient id={`${id}a`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#2f6bff" stopOpacity="0" />
          <stop offset="0.38" stopColor="#5aa2ff" stopOpacity="0.75" />
          <stop offset="0.62" stopColor="#bfe3ff" stopOpacity="1" />
          <stop offset="1" stopColor="#2f6bff" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}s`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="0.1" stopColor="#d9ecff" stopOpacity="0.6" />
          <stop offset="0.35" stopColor="#5b95ff" stopOpacity="0.16" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
        <filter id={`${id}g`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
      </defs>
      <circle cx="800" cy="2520" r="1890" fill="none" stroke={`url(#${id}a)`} strokeWidth="46" filter={`url(#${id}g)`} opacity="0.75" />
      <circle cx="800" cy="2520" r="1870" fill={`url(#${id}b)`} />
      <circle cx="800" cy="2520" r="1870" fill="none" stroke={`url(#${id}a)`} strokeWidth="2.2" />
      <ellipse cx="1010" cy="652" rx="520" ry="120" fill={`url(#${id}s)`} />
    </svg>
  );
}

/** Полный фон сцены: глубокий космос, звёзды, планета, зерно. */
export function SpaceScene({ planet = true, className }: { planet?: boolean; className?: string }) {
  return (
    <div className={cx('pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-black', className)} aria-hidden>
      <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_70%_110%,#0b1f45_0%,#030814_45%,#000_75%)]" />
      <Stars className="animate-fade-in" />
      {planet && <Planet className="animate-fade-in" />}
      <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/20 to-transparent" />
    </div>
  );
}

/** Тёмная полоса-герой во всю ширину. Внутри неё всегда тёмная тема. */
export function HeroBand({ children, className, planet = true }: { children: ReactNode; className?: string; planet?: boolean }) {
  return (
    <section className={cx('dark grain relative isolate overflow-hidden bg-black text-fg', className)}>
      <SpaceScene planet={planet} />
      <div className="relative">{children}</div>
    </section>
  );
}

// Геометрия дуги в пикселях контейнера (размер измеряется), чтобы линии и точки не искажались.
type Pt = { x: number; y: number };
function makeGeo(w: number, h: number) {
  const P0 = { x: w * 0.035, y: h * 0.82 };
  const P1 = { x: w * 0.5, y: -h * 0.08 };
  const P2 = { x: w * 0.965, y: h * 0.82 };
  const at = (t: number): Pt => ({
    x: (1 - t) * (1 - t) * P0.x + 2 * (1 - t) * t * P1.x + t * t * P2.x,
    y: (1 - t) * (1 - t) * P0.y + 2 * (1 - t) * t * P1.y + t * t * P2.y,
  });
  /** Часть кривой от начала до t (деление по де Кастельжо). */
  const sub = (t: number) => {
    const q = { x: P0.x + t * (P1.x - P0.x), y: P0.y + t * (P1.y - P0.y) };
    const e = at(t);
    return `M${P0.x} ${P0.y} Q${q.x} ${q.y} ${e.x} ${e.y}`;
  };
  return { at, sub, full: `M${P0.x} ${P0.y} Q${P1.x} ${P1.y} ${P2.x} ${P2.y}` };
}

/**
 * Маршрут посылки: 7 этапов на дуге, пройденная часть — сплошной линией, по ней бежит «комета».
 * Без status — декоративная версия (только концы маршрута).
 */
export function RouteMap({ status, className, showLabels = true }: { status?: StatusKey; className?: string; showLabels?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setSize((prev) => (prev && prev.w === el.clientWidth && prev.h === el.clientHeight ? prev : { w: el.clientWidth, h: el.clientHeight }));
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);

  const n = STATUSES.length;
  const current = status ? statusIndex(status) : -1;
  const finished = status === "delivered";
  const t = status ? current / (n - 1) : 1;
  const tone = status ? STATUS_TONE[status] : null;
  const geo = useMemo(() => (size ? makeGeo(size.w, size.h) : null), [size]);
  const progress = geo ? geo.sub(Math.max(t, 0.0001)) : "";
  const cometColor = tone?.hex ?? "#9cc7ff";

  return (
    <div
      ref={ref}
      className={cx("relative", className)}
      role={status ? "img" : undefined}
      aria-label={status ? `Маршрут: этап ${current + 1} из ${n}` : undefined}
      aria-hidden={status ? undefined : true}
    >
      {geo && size && (
        <>
          <svg width={size.w} height={size.h} className="absolute inset-0 overflow-visible">
            <path d={geo.full} fill="none" stroke="rgb(255 255 255 / 0.3)" strokeWidth="1.25" strokeDasharray="2 6" strokeLinecap="round" />
            {status && (
              <path
                d={progress}
                fill="none"
                stroke="#fff"
                strokeWidth="1.75"
                pathLength={1}
                strokeDasharray="1 1"
                style={{ animation: "draw 1.6s var(--ease-in-out-quart) 0.2s both" }}
              />
            )}
            {(!status || (current > 0 && !finished)) && (
              <path
                d={status ? progress : geo.full}
                fill="none"
                stroke={cometColor}
                strokeWidth="6"
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="0 2"
                style={{
                  filter: `drop-shadow(0 0 5px ${cometColor}) drop-shadow(0 0 12px ${cometColor})`,
                  animation: `comet ${status ? 2.6 : 5.5}s cubic-bezier(0.45, 0, 0.25, 1) ${status ? 1.8 : 0.8}s infinite both`,
                }}
              />
            )}
          </svg>

          {status &&
            STATUSES.map((s, i) => {
              const p = geo.at(i / (n - 1));
              const done = i < current || finished;
              const active = i === current;
              return (
                <span key={s.key} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: p.x, top: p.y }} title={s.label}>
                  {active ? (
                    <span className="relative flex size-3.5">
                      <span className={cx("absolute inset-0 animate-pulse-ring rounded-full", tone?.dot)} />
                      <span className={cx("relative size-3.5 rounded-full ring-2 ring-black", tone?.dot)} />
                    </span>
                  ) : (
                    <span
                      className={cx("block size-2 rounded-full", done ? "bg-white" : "border border-white/45 bg-black")}
                      style={{ animation: `fade-in 0.4s ease-out ${0.25 + i * 0.18}s both` }}
                    />
                  )}
                </span>
              );
            })}

          {status && showLabels && current >= 0 && (() => {
            const p = geo.at(current / (n - 1));
            const k = p.x / size.w;
            const tx = k > 0.82 ? "calc(-100% + 10px)" : k < 0.18 ? "-10px" : "-50%";
            return (
              <span
                className={cx("eyebrow absolute text-[10px] whitespace-nowrap", tone?.text)}
                style={{ left: p.x, top: p.y, translate: `${tx} calc(-100% - 14px)`, animation: "fade-in 0.6s ease-out 1.2s both" }}
              >
                {STATUSES[current].short}
              </span>
            );
          })()}
        </>
      )}

      {showLabels && (
        <>
          <span className="eyebrow absolute bottom-0 left-0 translate-y-full pt-2 text-[10px] text-white/55">Китай</span>
          <span className="eyebrow absolute right-0 bottom-0 translate-y-full pt-2 text-[10px] text-white/55">Кыргызстан</span>
        </>
      )}
    </div>
  );
}
