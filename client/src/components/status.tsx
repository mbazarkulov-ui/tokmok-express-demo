// Отображение статусов: бейдж, «полётная» шкала этапов, вертикальный маршрут и история.
import { Check } from 'lucide-react';
import type { CSSProperties } from 'react';
import { STATUSES, statusIndex, statusLabel, type StatusKey } from '../../../shared/statuses.ts';
import type { HistoryEntry } from '../../../shared/types.ts';
import { formatFull } from '../lib/format.ts';
import { cx } from './ui.tsx';

// Цвет каждого этапа пути: полные имена классов, чтобы Tailwind их нашёл. hex — для SVG и графиков.
export const STATUS_TONE: Record<StatusKey, { badge: string; dot: string; bar: string; text: string; hex: string }> = {
  cn_received: {
    badge: 'border-slate-400/35 bg-slate-400/10 text-slate-600 dark:text-slate-300',
    dot: 'bg-slate-400',
    bar: 'bg-slate-400',
    text: 'text-slate-600 dark:text-slate-300',
    hex: '#94a3b8',
  },
  cn_sent: {
    badge: 'border-sky-500/35 bg-sky-500/10 text-sky-700 dark:text-sky-300',
    dot: 'bg-sky-500',
    bar: 'bg-sky-500',
    text: 'text-sky-700 dark:text-sky-300',
    hex: '#0ea5e9',
  },
  in_transit: {
    badge: 'border-blue-500/35 bg-blue-500/10 text-blue-700 dark:text-blue-300',
    dot: 'bg-blue-500',
    bar: 'bg-blue-500',
    text: 'text-blue-700 dark:text-blue-300',
    hex: '#3b82f6',
  },
  kg_arrived: {
    badge: 'border-violet-500/35 bg-violet-500/10 text-violet-700 dark:text-violet-300',
    dot: 'bg-violet-500',
    bar: 'bg-violet-500',
    text: 'text-violet-700 dark:text-violet-300',
    hex: '#8b5cf6',
  },
  kg_warehouse: {
    badge: 'border-teal-500/35 bg-teal-500/10 text-teal-700 dark:text-teal-300',
    dot: 'bg-teal-500',
    bar: 'bg-teal-500',
    text: 'text-teal-700 dark:text-teal-300',
    hex: '#14b8a6',
  },
  ready: {
    badge: 'border-amber-500/45 bg-amber-500/12 text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500',
    bar: 'bg-amber-500',
    text: 'text-amber-700 dark:text-amber-300',
    hex: '#f59e0b',
  },
  delivered: {
    badge: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500',
    bar: 'bg-emerald-500',
    text: 'text-emerald-700 dark:text-emerald-300',
    hex: '#22c55e',
  },
};

/** Точка статуса; у посылок в движении — расходящееся кольцо. */
export function StatusDot({ status, pulse, className }: { status: StatusKey; pulse?: boolean; className?: string }) {
  const tone = STATUS_TONE[status] ?? STATUS_TONE.cn_received;
  return (
    <span className={cx('relative inline-flex size-1.5 shrink-0', className)} aria-hidden>
      {pulse && <span className={cx('absolute inset-0 animate-pulse-ring rounded-full', tone.dot)} />}
      <span className={cx('relative inline-flex size-full rounded-full', tone.dot)} />
    </span>
  );
}

export function StatusBadge({ status, short, className }: { status: StatusKey; short?: boolean; className?: string }) {
  const def = STATUSES.find((s) => s.key === status);
  const tone = STATUS_TONE[status] ?? STATUS_TONE.cn_received;
  const moving = status !== 'delivered' && status !== 'cn_received';
  return (
    <span
      className={cx(
        'inline-flex items-center gap-2 rounded-xs border px-2 py-[5px] font-display text-[10.5px] leading-none font-semibold tracking-[0.12em] whitespace-nowrap uppercase',
        tone.badge,
        className,
      )}
    >
      <StatusDot status={status} pulse={moving} />
      {short ? def?.short : def?.label}
    </span>
  );
}

/** Шкала из 7 этапов: пройденные, текущий (с бегущим бликом) и будущие. */
export function StatusProgress({ status, compact }: { status: StatusKey; compact?: boolean }) {
  const current = statusIndex(status);
  const tone = STATUS_TONE[status];
  const done = status === 'delivered';
  return (
    <div>
      <ol className="flex items-center gap-[3px]" aria-label={`Этап ${current + 1} из ${STATUSES.length}: ${statusLabel(status)}`}>
        {STATUSES.map((s, i) => (
          <li key={s.key} title={s.label} className={cx('relative flex-1 overflow-hidden rounded-[1px] bg-line', compact ? 'h-[3px]' : 'h-1')}>
            {i <= current && (
              <span
                className={cx('absolute inset-0 origin-left', i < current ? (done ? tone.bar : 'bg-fg/70') : tone.bar)}
                style={{ animation: `grow-x 0.7s var(--ease-out-expo) ${i * 70}ms both` }}
              />
            )}
            {i === current && !done && (
              <span
                className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/80 to-transparent"
                style={{ animation: 'shimmer-run 2.4s ease-in-out 0.8s infinite both' }}
              />
            )}
          </li>
        ))}
      </ol>
      {!compact && (
        <div className="mt-3 flex items-center justify-between">
          <span className="eyebrow text-[10px] text-subtle">Китай</span>
          <span className={cx('eyebrow text-[10px]', tone.text)}>
            Этап {current + 1} / {STATUSES.length}
          </span>
          <span className="eyebrow text-[10px] text-subtle">Выдача</span>
        </div>
      )}
    </div>
  );
}

/** Вертикальный маршрут посылки с отметками времени — для кабинета клиента. */
export function StatusSteps({ status, history }: { status: StatusKey; history: HistoryEntry[] }) {
  const current = statusIndex(status);
  const reachedAt = new Map<string, string>();
  for (const h of [...history].reverse()) reachedAt.set(h.newStatus, h.createdAt);
  const finished = status === 'delivered';
  return (
    <ol>
      {STATUSES.map((s, i) => {
        const done = i < current || finished;
        const active = i === current && !finished;
        const at = reachedAt.get(s.key);
        return (
          <li key={s.key} className="reveal relative flex gap-4 pb-6 last:pb-0" style={{ '--i': i } as CSSProperties}>
            {i < STATUSES.length - 1 && (
              <span className="absolute top-8 bottom-1 left-[13px] w-px bg-line" aria-hidden>
                {(i < current || finished) && (
                  <span className="absolute inset-0 origin-top bg-fg/60" style={{ animation: `grow-y 0.6s var(--ease-out-expo) ${300 + i * 90}ms both` }} />
                )}
              </span>
            )}
            <span
              className={cx(
                'relative z-10 flex size-[27px] shrink-0 items-center justify-center rounded-full border font-display text-[11px] font-semibold tabular-nums',
                done && 'border-fg bg-fg text-canvas',
                active && 'border-transparent text-white',
                !done && !active && 'border-line-strong bg-surface text-subtle',
              )}
            >
              {active && <span className={cx('absolute inset-0 animate-pulse-ring rounded-full', STATUS_TONE[s.key].dot)} aria-hidden />}
              {active && <span className={cx('absolute inset-0 rounded-full', STATUS_TONE[s.key].dot)} aria-hidden />}
              <span className="relative">{done ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}</span>
            </span>
            <div className="min-w-0 pt-1">
              <p className={cx('text-[15px] leading-snug', active ? 'font-semibold text-fg' : done ? 'text-fg' : 'text-subtle')}>{s.label}</p>
              {(done || active) && at && <p className="mt-0.5 font-display text-xs tracking-wide text-subtle tabular-nums">{formatFull(at)}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** История изменений статуса (новые сверху). userName показывается, только если сервер его прислал. */
export function HistoryTimeline({ items }: { items: HistoryEntry[] }) {
  if (items.length === 0) return <p className="text-sm text-muted">История пока пуста.</p>;
  return (
    <ol className="relative">
      {items.map((h, i) => (
        <li key={h.id} className="reveal relative flex gap-4 pb-6 last:pb-0" style={{ '--i': i } as CSSProperties}>
          {i < items.length - 1 && <span className="absolute top-5 bottom-0 left-[5px] w-px bg-line" aria-hidden />}
          <span className="relative z-10 mt-[7px] flex size-[11px] shrink-0 items-center justify-center" aria-hidden>
            {i === 0 && <span className={cx('absolute inset-0 animate-pulse-ring rounded-full', STATUS_TONE[h.newStatus]?.dot)} />}
            <span className={cx('relative size-[11px] rounded-full ring-4 ring-surface', STATUS_TONE[h.newStatus]?.dot)} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-medium text-fg">{statusLabel(h.newStatus)}</p>
            <p className="mt-1 font-display text-xs tracking-wide text-subtle tabular-nums">
              <time dateTime={h.createdAt}>{formatFull(h.createdAt)}</time>
              {h.userName !== undefined && <span className="text-muted"> · {h.userName ?? 'сотрудник удалён'}</span>}
            </p>
            {h.oldStatus && <p className="mt-1 text-xs text-subtle">было: {statusLabel(h.oldStatus)}</p>}
            {h.comment && <p className="mt-2.5 border-l-2 border-line-strong bg-surface-2 px-3 py-2 text-sm text-fg">{h.comment}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
