import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';
import { useApi, useDocumentTitle } from '../../lib/hooks.ts';
import { useAuth } from '../../lib/auth.tsx';
import { formatDateTime, plural } from '../../lib/format.ts';
import { CountUp } from '../../lib/motion.tsx';
import { HeroBand } from '../../components/hero.tsx';
import { Page } from '../../components/page.tsx';
import { PhotoThumb } from '../../components/photo.tsx';
import { StatusBadge, StatusProgress } from '../../components/status.tsx';
import { Card, EmptyState, ErrorState, Segmented, Skeleton, cx } from '../../components/ui.tsx';
import { formatKg, formatSom } from '../../../../shared/money.ts';
import { STATUS_GROUPS } from '../../../../shared/statuses.ts';
import type { ClientParcel } from '../../../../shared/types.ts';

type Filter = 'active' | 'delivered' | 'all';

function HeroStat({ label, children, i, highlight }: { label: string; children: ReactNode; i: number; highlight?: boolean }) {
  return (
    <div className={cx('reveal min-w-0 border-l pl-4 sm:pl-5', highlight ? 'border-amber-400' : 'border-white/15')} style={{ '--i': i, '--d': '250ms' } as CSSProperties}>
      <p className={cx('stat-num text-[40px] sm:text-[52px]', highlight ? 'text-amber-300' : 'text-white')}>{children}</p>
      <p className="eyebrow mt-2 text-[9.5px] leading-snug text-white/70 sm:text-[10.5px]">{label}</p>
    </div>
  );
}

export function MyParcelsPage() {
  useDocumentTitle('Мои посылки');
  const { user } = useAuth();
  const { data, error, reload } = useApi<ClientParcel[]>('/api/my/parcels');
  const [filter, setFilter] = useState<Filter>('active');

  const firstName = user?.name.split(/\s+/)[0] ?? '';
  const all = data ?? [];
  const active = all.filter((p) => p.status !== 'delivered');
  const shown = filter === 'all' ? all : filter === 'delivered' ? all.filter((p) => p.status === 'delivered') : active;
  const inTransit = all.filter((p) => [...STATUS_GROUPS.inTransit, 'cn_received'].includes(p.status)).length;
  const ready = all.filter((p) => p.status === 'ready').length;

  const hero = (
    <HeroBand>
      <div className="mx-auto max-w-3xl px-4 pt-10 pb-12 sm:px-6 sm:pt-14 sm:pb-16">
        <p className="eyebrow reveal text-accent">Личный кабинет · код {user?.clientCode}</p>
        <h1 className="headline mt-4 text-[40px] sm:text-[60px]">
          <span className="rise">Здравствуйте,</span>
          <br />
          <span className="rise text-white/60" style={{ '--i': 1 } as CSSProperties}>
            {firstName}
          </span>
        </h1>
        <p className="reveal mt-5 max-w-md text-sm leading-relaxed text-white/70 sm:text-[15px]" style={{ '--d': '300ms' } as CSSProperties}>
          Указывайте код <b className="font-display font-semibold tracking-[0.08em] text-white">{user?.clientCode}</b> при заказе на склад в Китае — посылка появится здесь сразу после приёмки.
        </p>
        {data && (
          <div className="mt-10 grid grid-cols-3 gap-3">
            <HeroStat i={0} label="всего">
              <CountUp value={all.length} />
            </HeroStat>
            <HeroStat i={1} label="в Китае и в пути">
              <CountUp value={inTransit} />
            </HeroStat>
            <HeroStat i={2} label="готово к выдаче" highlight={ready > 0}>
              <CountUp value={ready} />
            </HeroStat>
          </div>
        )}
      </div>
    </HeroBand>
  );

  return (
    <Page hero={hero} narrow>
      <div className="mb-5">
        <Segmented
          label="Фильтр посылок"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'active', label: `Активные${data ? ` · ${active.length}` : ''}` },
            { value: 'delivered', label: 'Выданные' },
            { value: 'all', label: 'Все' },
          ]}
        />
      </div>

      {error ? (
        <Card>
          <ErrorState message={error.message} onRetry={reload} />
        </Card>
      ) : !data ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i} className="flex gap-4 p-4">
              <Skeleton className="size-24" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-4 w-28" />
              </div>
            </Card>
          ))}
        </div>
      ) : shown.length === 0 ? (
        <Card>
          <EmptyState
            title={filter === 'delivered' ? 'Выданных посылок пока нет' : all.length === 0 ? 'Посылок пока нет' : 'Активных посылок нет'}
            text={all.length === 0 ? 'Когда склад в Китае примет посылку с вашим кодом, она появится здесь.' : undefined}
          />
        </Card>
      ) : (
        <ul key={filter} className="space-y-3" data-testid="my-parcels">
          {shown.map((p, i) => (
            <li key={p.id} className="reveal" style={{ '--i': i } as CSSProperties}>
              <Link
                to={`/my/parcels/${p.id}`}
                data-track={p.track}
                className={cx(
                  'group relative flex gap-4 overflow-hidden rounded-sm border bg-surface p-3.5 shadow-card transition-[border-color,translate] duration-500 ease-out-expo hover:-translate-y-0.5 hover:border-fg/30 sm:p-4',
                  p.status === 'ready' ? 'border-amber-500/50' : 'border-line',
                )}
              >
                {p.status === 'ready' && <span className="absolute inset-y-0 left-0 w-[3px] bg-amber-500" aria-hidden />}
                <PhotoThumb src={p.photoUrl} alt={`Фото посылки ${p.track}`} className="size-[88px] shrink-0 rounded-xs sm:size-24" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate font-mono text-[13px] font-semibold text-fg sm:text-sm">{p.track}</p>
                    <ArrowRight className="size-4 shrink-0 -translate-x-1 text-subtle transition-[translate,color] duration-500 ease-out-expo group-hover:translate-x-0 group-hover:text-fg" />
                  </div>
                  {p.description && <p className="mt-0.5 truncate text-sm text-muted">{p.description}</p>}
                  <p className="mt-1 font-display text-[15px] text-muted tabular-nums">
                    {formatKg(p.weight)} · <span className="font-semibold text-fg">{formatSom(p.cost)}</span>
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    <StatusBadge status={p.status} short />
                    <span className="font-display text-[11px] tracking-wide text-subtle">{formatDateTime(p.updatedAt)}</span>
                  </div>
                  {p.status !== 'delivered' && (
                    <div className="mt-3 max-w-xs">
                      <StatusProgress status={p.status} compact />
                    </div>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data && all.length > 0 && (
        <p className="eyebrow mt-8 text-center text-[10px] text-subtle">
          {all.length} {plural(all.length, 'посылка', 'посылки', 'посылок')} · стоимость = вес × тариф
        </p>
      )}
    </Page>
  );
}
