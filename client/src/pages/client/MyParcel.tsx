import { Link, useParams } from 'react-router';
import type { CSSProperties } from 'react';
import { ArrowLeft, PackageCheck } from 'lucide-react';
import { useApi, useDocumentTitle } from '../../lib/hooks.ts';
import { formatFull } from '../../lib/format.ts';
import { Reveal } from '../../lib/motion.tsx';
import { CopyButton } from '../../components/common.tsx';
import { HeroBand, RouteMap } from '../../components/hero.tsx';
import { Page } from '../../components/page.tsx';
import { PhotoViewer } from '../../components/photo.tsx';
import { HistoryTimeline, StatusBadge, StatusSteps } from '../../components/status.tsx';
import { Card, CardHeader, ErrorState, LoadingBlock, SpecRow, buttonClass } from '../../components/ui.tsx';
import { formatKg, formatSom } from '../../../../shared/money.ts';
import { STATUSES, statusIndex } from '../../../../shared/statuses.ts';
import type { ClientParcelDetail } from '../../../../shared/types.ts';

export function MyParcelPage() {
  const { id } = useParams();
  const { data: p, error, reload } = useApi<ClientParcelDetail>(`/api/my/parcels/${id}`);
  useDocumentTitle(p ? `Посылка ${p.track}` : 'Посылка');

  if (error) {
    return (
      <Page narrow>
        <Card>
          <ErrorState message={error.status === 404 ? 'Посылка не найдена.' : error.message} onRetry={error.status === 404 ? undefined : reload} />
          <div className="pb-10 text-center">
            <Link to="/my" className={buttonClass('secondary', 'sm')}>
              К моим посылкам
            </Link>
          </div>
        </Card>
      </Page>
    );
  }
  if (!p || p.id !== Number(id)) return <LoadingBlock />;

  const hero = (
    <HeroBand planet={false}>
      {p.photoUrl && (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <img src={p.photoUrl} alt="" className="size-full scale-105 animate-[fade-in_1.4s_ease-out_both] object-cover opacity-30 blur-[4px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/75 to-black/55" />
        </div>
      )}
      <div className="relative mx-auto max-w-3xl px-4 pt-7 pb-14 sm:px-6 sm:pt-9">
        <Link to="/my" className="group eyebrow inline-flex items-center gap-2 text-white/60 transition-colors hover:text-white">
          <ArrowLeft className="size-3.5 transition-transform duration-500 ease-out-expo group-hover:-translate-x-1" /> Мои посылки
        </Link>
        <p className="eyebrow reveal mt-8 text-accent">
          Посылка · этап {statusIndex(p.status) + 1} из {STATUSES.length}
        </p>
        <div className="mt-3 flex items-center gap-2">
          <h1 className="min-w-0 font-display text-[30px] leading-none font-semibold tracking-[0.04em] break-all sm:text-[44px]">
            <span className="rise" data-testid="my-parcel-track">
              {p.track}
            </span>
          </h1>
          <CopyButton text={p.track} label="Скопировать трек-код" className="shrink-0 text-white/60 hover:bg-white/10 hover:text-white" />
        </div>
        <div className="reveal mt-4" style={{ '--d': '200ms' } as CSSProperties}>
          <StatusBadge status={p.status} className="text-[11px]" />
        </div>
        <RouteMap key={p.status} status={p.status} className="mt-14 h-24 sm:h-28" />
      </div>
    </HeroBand>
  );

  return (
    <Page hero={hero} narrow>
      {p.status === 'ready' && (
        <div className="reveal mb-6 flex gap-4 border-l-2 border-amber-500 bg-amber-500/10 px-5 py-4">
          <PackageCheck className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-300" />
          <div>
            <p className="eyebrow text-[11px] text-amber-700 dark:text-amber-300">Посылка готова к выдаче</p>
            <p className="mt-1 text-sm text-fg">Назовите код клиента или трек-код при получении.</p>
          </div>
        </div>
      )}

      <div className="space-y-6">
        <Reveal>
          <Card>
            <div className="p-4 sm:p-5">
              <PhotoViewer src={p.photoUrl} alt={`Фото посылки ${p.track}`} />
            </div>
            <dl className="border-t border-line px-4 sm:px-5">
              <SpecRow label="Вес" data-testid="my-weight">
                {formatKg(p.weight)}
              </SpecRow>
              <SpecRow label="Тариф">{formatSom(p.tariff)}/кг</SpecRow>
              <SpecRow label="Стоимость доставки" strong data-testid="my-cost">
                {formatSom(p.cost)}
              </SpecRow>
            </dl>
            {p.description && (
              <div className="border-t border-line px-4 py-4 sm:px-5">
                <p className="eyebrow text-[10px] text-subtle">Описание</p>
                <p className="mt-1.5 text-sm text-fg">{p.description}</p>
              </div>
            )}
            <p className="border-t border-line px-4 py-3 text-xs text-subtle sm:px-5">Добавлена {formatFull(p.createdAt)}. Стоимость рассчитана: вес × тариф.</p>
          </Card>
        </Reveal>

        <Reveal>
          <Card>
            <CardHeader title="Где посылка" />
            <div className="p-5 sm:p-6">
              <StatusSteps status={p.status} history={p.history} />
            </div>
          </Card>
        </Reveal>

        <Reveal>
          <Card>
            <CardHeader title="История статусов" />
            <div className="p-5 sm:p-6" data-testid="my-history">
              <HistoryTimeline items={p.history} />
            </div>
          </Card>
        </Reveal>
      </div>
    </Page>
  );
}
