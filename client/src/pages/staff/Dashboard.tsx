import { Link } from 'react-router';
import { ArrowRight, Plus } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import { useApi, useDocumentTitle } from '../../lib/hooks.ts';
import { useAuth } from '../../lib/auth.tsx';
import { formatDateTime } from '../../lib/format.ts';
import { CountUp, Reveal } from '../../lib/motion.tsx';
import { PhotoThumb } from '../../components/photo.tsx';
import { HeroBand } from '../../components/hero.tsx';
import { Page } from '../../components/page.tsx';
import { STATUS_TONE, StatusBadge, StatusDot } from '../../components/status.tsx';
import { ArrowLink, Card, CardHeader, EmptyState, ErrorState, Skeleton, buttonClass, cx } from '../../components/ui.tsx';
import { formatInt, formatSomAmount, formatKg, formatSom } from '../../../../shared/money.ts';
import { statusLabel } from '../../../../shared/statuses.ts';
import type { DashboardData } from '../../../../shared/types.ts';

function greeting(): string {
  const h = new Date().getHours();
  return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер';
}

/** Показатель в духе «счётчиков миссий»: крупная тонкая цифра и подпись прописными. */
function Stat({ label, hint, children, i, className }: { label: string; hint?: ReactNode; children: ReactNode; i: number; className?: string }) {
  return (
    <div className={cx('reveal min-w-0 border-l border-white/15 pl-5', className)} style={{ '--i': i, '--d': '250ms' } as CSSProperties}>
      <p className="stat-num text-[44px] text-white sm:text-[54px]">{children}</p>
      <p className="eyebrow mt-3 text-[10.5px] text-white">{label}</p>
      {hint && <p className="mt-1 text-xs text-white/50">{hint}</p>}
    </div>
  );
}

export function DashboardPage() {
  useDocumentTitle('Сводка');
  const { user } = useAuth();
  const { data, error, reload } = useApi<DashboardData>('/api/dashboard');
  const today = new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  const firstName = user?.name?.split(' ')[0] ?? '';
  const share = (n: number) => (data && data.totals.all > 0 ? Math.round((n / data.totals.all) * 100) : 0);

  const hero = (
    <HeroBand>
      <div className="mx-auto max-w-[1400px] px-4 pt-12 pb-14 sm:px-6 lg:px-10 lg:pt-16 lg:pb-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <p className="eyebrow reveal text-accent">
              {greeting()}, {firstName} · {today}
            </p>
            <h1 className="headline mt-4 text-[52px] sm:text-[72px] lg:text-[88px]">
              <span className="rise">Сводка</span>
            </h1>
          </div>
          <div className="reveal flex flex-wrap gap-2" style={{ '--d': '200ms' } as CSSProperties}>
            <Link to="/app/parcels/new" className={buttonClass('primary', 'lg')}>
              <Plus /> Новая посылка
            </Link>
            <Link to="/app/parcels" className={buttonClass('secondary', 'lg', 'hidden sm:inline-flex')}>
              Все посылки
            </Link>
          </div>
        </div>

        {error ? null : !data ? (
          <div className="mt-14 grid grid-cols-2 gap-y-10 md:grid-cols-3 xl:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="border-l border-white/15 pl-5">
                <Skeleton className="h-12 w-20 opacity-30" />
                <Skeleton className="mt-4 h-3 w-24 opacity-30" />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-14 grid grid-cols-2 gap-y-10 md:grid-cols-3 xl:grid-cols-6" data-testid="kpis">
            <Stat i={0} label="Всего посылок" hint={`${formatKg(data.totals.weightTotal)} общий вес`}>
              <CountUp value={data.totals.all} format={formatInt} />
            </Stat>
            <Stat i={1} label="В пути" hint="отправлены и в дороге">
              <CountUp value={data.totals.inTransit} format={formatInt} />
            </Stat>
            <Stat i={2} label="Прибыли в КР" hint="прибыли и на складе">
              <CountUp value={data.totals.arrived} format={formatInt} />
            </Stat>
            <Stat i={3} label="Готовы к выдаче" hint="ждут клиента">
              <CountUp value={data.totals.ready} format={formatInt} />
            </Stat>
            <Stat i={4} label="Выданы" hint="клиент забрал">
              <CountUp value={data.totals.delivered} format={formatInt} />
            </Stat>
            <Stat i={5} label="Стоимость доставки, сом" hint="расчёт по всем посылкам, не оплата" className="col-span-2 md:col-span-1">
              <span className="whitespace-nowrap">
                <CountUp value={data.totals.costTotal} format={(n) => (n === data.totals.costTotal ? formatSomAmount(n) : formatInt(n))} />
              </span>
            </Stat>
          </div>
        )}
      </div>
    </HeroBand>
  );

  if (error) {
    return (
      <Page hero={hero}>
        <Card>
          <ErrorState message={error.message} onRetry={reload} />
        </Card>
      </Page>
    );
  }

  return (
    <Page hero={hero}>
      {!data ? (
        <Card className="p-6">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="mt-6 h-28 w-full" />
        </Card>
      ) : (
        <div className="space-y-8">
          <Reveal>
            <Card>
              <CardHeader
                title="Посылки по этапам пути"
                subtitle="Нажмите на этап, чтобы открыть список"
                action={<ArrowLink to="/app/parcels" className="hidden sm:inline-flex">Все посылки</ArrowLink>}
              />
              <div className="p-5 sm:p-6">
                <ol className="grid grid-cols-1 gap-px overflow-hidden rounded-xs border border-line bg-line sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
                  {data.byStatus.map((s, i) => (
                    <li key={s.status} className="bg-surface">
                      <Link to={`/app/parcels?status=${s.status}`} className="group relative flex h-full flex-col p-4 transition-colors duration-300 hover:bg-surface-2 xl:min-h-40">
                        <span className="flex items-center justify-between">
                          <span className="font-display text-[11px] font-semibold tracking-[0.2em] text-subtle">0{i + 1}</span>
                          <StatusDot status={s.status} pulse={s.count > 0 && s.status !== 'delivered' && s.status !== 'cn_received'} />
                        </span>
                        <span className="stat-num mt-4 text-[40px] text-fg">
                          <CountUp value={s.count} delay={i * 60} />
                        </span>
                        <span className="mt-2 text-sm leading-snug text-muted transition-colors group-hover:text-fg">{statusLabel(s.status)}</span>
                        <span className="mt-auto flex items-center gap-2 pt-4" title={`Доля: ${share(s.count)}%`}>
                          <span className="h-[3px] flex-1 overflow-hidden rounded-[1px] bg-line" aria-hidden>
                            <span
                              className="block h-full origin-left bg-fg/70"
                              style={{ width: `${share(s.count)}%`, animation: `grow-x 0.9s var(--ease-out-expo) ${300 + i * 80}ms both` }}
                            />
                          </span>
                          <span className="font-display text-[11px] text-subtle tabular-nums">{share(s.count)}%</span>
                        </span>
                        <span className={cx('absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 transition-transform duration-500 ease-out-expo group-hover:scale-x-100', STATUS_TONE[s.status].bar)} />
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            </Card>
          </Reveal>

          <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
            <Reveal>
              <Card className="h-full">
                <CardHeader title="Последние посылки" action={<ArrowLink to="/app/parcels">Все</ArrowLink>} />
                {data.recentParcels.length === 0 ? (
                  <EmptyState title="Посылок пока нет" />
                ) : (
                  <ul className="divide-y divide-line">
                    {data.recentParcels.map((p, i) => (
                      <li key={p.id} className="reveal-fade" style={{ '--i': i } as CSSProperties}>
                        <Link to={`/app/parcels/${p.id}`} className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2">
                          <PhotoThumb src={p.photoUrl} alt="" className="size-12 shrink-0 rounded-xs" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-mono text-[13px] font-medium text-fg">{p.track}</p>
                            <p className="mt-0.5 truncate text-xs text-muted">
                              {p.clientCode} · {formatKg(p.weight)} · {formatSom(p.cost)}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1.5">
                            <StatusBadge status={p.status} short />
                            <span className="font-display text-[11px] tracking-wide text-subtle">{formatDateTime(p.createdAt)}</span>
                          </div>
                          <ArrowRight className="hidden size-4 shrink-0 -translate-x-1 text-subtle opacity-0 transition-[opacity,translate] duration-500 ease-out-expo group-hover:translate-x-0 group-hover:opacity-100 sm:block" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </Reveal>

            <Reveal delay={120}>
              <Card className="h-full">
                <CardHeader title="Последние изменения статусов" action={<ArrowLink to="/app/activity">Журнал</ArrowLink>} />
                {data.recentChanges.length === 0 ? (
                  <EmptyState title="Изменений пока нет" />
                ) : (
                  <ul className="divide-y divide-line">
                    {data.recentChanges.map((c, i) => (
                      <li key={c.id} className="reveal-fade" style={{ '--i': i } as CSSProperties}>
                        <Link to={`/app/parcels/${c.parcelId}`} className="group flex gap-4 px-5 py-3.5 transition-colors hover:bg-surface-2">
                          <StatusDot status={c.newStatus} className="mt-2" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm text-fg">
                              <span className="font-mono text-[13px] font-medium">{c.track}</span>
                              <span className="text-subtle"> · {c.clientCode}</span>
                            </p>
                            <p className="mt-0.5 truncate text-sm text-muted">
                              {c.oldStatus ? `${statusLabel(c.oldStatus)} → ` : ''}
                              <span className={cx('font-medium', STATUS_TONE[c.newStatus].text)}>{statusLabel(c.newStatus)}</span>
                            </p>
                            <p className="mt-1 font-display text-[11px] tracking-wide text-subtle">
                              {formatDateTime(c.createdAt)} · {c.userName ?? '—'}
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </Reveal>
          </div>
        </div>
      )}
    </Page>
  );
}
