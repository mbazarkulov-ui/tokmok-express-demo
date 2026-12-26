import { Link, useNavigate, useParams } from 'react-router';
import type { CSSProperties } from 'react';
import { ArrowLeft, ArrowRightLeft, Lock, Pencil, Trash2 } from 'lucide-react';
import { useApi, useDocumentTitle } from '../../lib/hooks.ts';
import { useAuth } from '../../lib/auth.tsx';
import { useParcelActions } from '../../lib/useParcelActions.tsx';
import { formatFull } from '../../lib/format.ts';
import { Reveal } from '../../lib/motion.tsx';
import { CopyButton } from '../../components/common.tsx';
import { HeroBand, RouteMap } from '../../components/hero.tsx';
import { Page } from '../../components/page.tsx';
import { PhotoViewer } from '../../components/photo.tsx';
import { HistoryTimeline, StatusBadge } from '../../components/status.tsx';
import { Button, Card, CardHeader, ErrorState, LoadingBlock, PageHeader, SpecRow, buttonClass } from '../../components/ui.tsx';
import { formatKg, formatSom } from '../../../../shared/money.ts';
import { statusIndex, STATUSES } from '../../../../shared/statuses.ts';
import type { StaffParcelDetail } from '../../../../shared/types.ts';

export function ParcelDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: p, error, reload, setData } = useApi<StaffParcelDetail>(`/api/parcels/${id}`);
  useDocumentTitle(p ? `Посылка ${p.track}` : 'Посылка');
  const actions = useParcelActions({
    onChanged: (updated) => (updated ? setData(updated) : reload()),
    onDeleted: () => navigate('/app/parcels', { replace: true }),
  });

  if (error) {
    return (
      <Page>
        <PageHeader title="Посылка" back={{ to: '/app/parcels', label: 'Посылки' }} />
        <Card>
          <ErrorState message={error.status === 404 ? 'Посылка не найдена или удалена.' : error.message} onRetry={error.status === 404 ? undefined : reload} />
        </Card>
      </Page>
    );
  }
  if (!p || p.id !== Number(id)) return <LoadingBlock />;

  const step = statusIndex(p.status) + 1;

  const hero = (
    <HeroBand planet={false}>
      {p.photoUrl && (
        <div className="pointer-events-none absolute inset-y-0 right-0 w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_40%)] sm:w-[62%]" aria-hidden>
          <img src={p.photoUrl} alt="" className="size-full scale-105 animate-[fade-in_1.4s_ease-out_both] object-cover opacity-40 blur-[4px]" />
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-black/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/60" />
        </div>
      )}
      <div className="relative mx-auto max-w-[1400px] px-4 pt-8 pb-16 sm:px-6 lg:px-10 lg:pt-10">
        <Link to="/app/parcels" className="group eyebrow inline-flex items-center gap-2 text-white/60 transition-colors hover:text-white">
          <ArrowLeft className="size-3.5 transition-transform duration-500 ease-out-expo group-hover:-translate-x-1" /> Посылки
        </Link>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <p className="eyebrow reveal text-accent">
              Этап {step} из {STATUSES.length} ·{' '}
              <Link to={`/app/clients/${p.clientId}`} className="text-white/80 transition-colors hover:text-white">
                {p.clientCode} — {p.clientName}
              </Link>
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
              <h1 className="font-display text-[34px] leading-none font-semibold tracking-[0.04em] break-all sm:text-[52px]">
                <span className="rise" data-testid="parcel-track">
                  {p.track}
                </span>
              </h1>
              <CopyButton text={p.track} label="Скопировать трек-код" className="text-white/60 hover:bg-white/10 hover:text-white" />
            </div>
            <div className="reveal mt-5" style={{ '--d': '200ms' } as CSSProperties}>
              <StatusBadge status={p.status} className="text-[11px]" />
            </div>
          </div>
          <div className="reveal flex flex-wrap gap-2" style={{ '--d': '300ms' } as CSSProperties}>
            {user?.role === 'admin' && (
              <Button variant="danger-ghost" onClick={() => actions.openDelete(p)} data-testid="delete-parcel">
                <Trash2 /> Удалить
              </Button>
            )}
            <Link to={`/app/parcels/${p.id}/edit`} className={buttonClass('secondary')} data-testid="edit-parcel">
              <Pencil /> Изменить
            </Link>
            <Button onClick={() => actions.openStatus(p)} data-testid="change-status">
              <ArrowRightLeft /> Сменить статус
            </Button>
          </div>
        </div>

        <RouteMap key={p.status} status={p.status} className="mt-16 h-24 sm:h-32" />
      </div>
    </HeroBand>
  );

  return (
    <Page hero={hero}>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="space-y-8">
          <Reveal>
            <Card>
              <CardHeader title="Данные посылки" />
              <dl className="px-5 sm:px-6">
                <SpecRow label="Вес" data-testid="parcel-weight">
                  {formatKg(p.weight)}
                </SpecRow>
                <SpecRow label="Тариф">{formatSom(p.tariff)} за кг</SpecRow>
                <SpecRow label="Стоимость доставки · расчёт" strong data-testid="parcel-cost">
                  {formatSom(p.cost)}
                </SpecRow>
                <SpecRow label="Клиент">
                  <Link to={`/app/clients/${p.clientId}`} className="transition-colors hover:text-accent">
                    {p.clientCode}
                  </Link>
                </SpecRow>
                <SpecRow label="Добавлена">
                  {formatFull(p.createdAt)}
                  {p.createdByName && <span className="block font-sans text-xs text-subtle">{p.createdByName}</span>}
                </SpecRow>
                <SpecRow label="Обновлена">{formatFull(p.updatedAt)}</SpecRow>
              </dl>
              <div className="space-y-5 border-t border-line p-5 sm:p-6">
                <div>
                  <p className="eyebrow text-[10px] text-subtle">Описание</p>
                  <p className="mt-2 text-sm whitespace-pre-line text-fg">{p.description || '—'}</p>
                </div>
                <div className="border-l-2 border-warn bg-warn-soft px-4 py-3">
                  <p className="eyebrow flex items-center gap-2 text-[10px] text-warn">
                    <Lock className="size-3.5" /> Внутреннее примечание — клиент не видит
                  </p>
                  <p className="mt-2 text-sm whitespace-pre-line text-fg" data-testid="internal-note">
                    {p.internalNote || <span className="text-subtle">Нет примечаний</span>}
                  </p>
                </div>
              </div>
            </Card>
          </Reveal>
        </div>

        <div className="space-y-8">
          <Reveal delay={80}>
            <Card>
              <CardHeader title="Фото" />
              <div className="p-5">
                <PhotoViewer
                  src={p.photoUrl}
                  alt={`Фото посылки ${p.track}`}
                  emptyAction={
                    <Link to={`/app/parcels/${p.id}/edit`} className={buttonClass('secondary', 'sm', 'mt-1')}>
                      Добавить фото
                    </Link>
                  }
                />
              </div>
            </Card>
          </Reveal>
          <Reveal delay={160}>
            <Card>
              <CardHeader title="История статусов" subtitle="Кто и когда менял статус" />
              <div className="p-5 sm:p-6" data-testid="history">
                <HistoryTimeline key={p.history.length} items={p.history} />
              </div>
            </Card>
          </Reveal>
        </div>
      </div>
      {actions.modals}
    </Page>
  );
}
