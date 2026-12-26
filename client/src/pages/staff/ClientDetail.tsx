import { useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { ArrowLeft, KeyRound, Pencil, Plus } from 'lucide-react';
import { useApi, useDocumentTitle } from '../../lib/hooks.ts';
import { useAuth } from '../../lib/auth.tsx';
import { useParcelActions } from '../../lib/useParcelActions.tsx';
import { formatFull } from '../../lib/format.ts';
import { CountUp, Reveal } from '../../lib/motion.tsx';
import { ClientFormModal } from '../../components/ClientFormModal.tsx';
import { HeroBand } from '../../components/hero.tsx';
import { Page } from '../../components/page.tsx';
import { ParcelsTable } from '../../components/ParcelsTable.tsx';
import { Button, Card, CardHeader, EmptyState, ErrorState, LoadingBlock, PageHeader, buttonClass } from '../../components/ui.tsx';
import { formatInt, formatSomAmount } from '../../../../shared/money.ts';
import type { ClientRow, Paged, StaffParcel } from '../../../../shared/types.ts';

function HeroStat({ label, children, i }: { label: string; children: ReactNode; i: number }) {
  return (
    <div className="reveal min-w-0 border-l border-white/15 pl-5" style={{ '--i': i, '--d': '250ms' } as CSSProperties}>
      <div className="stat-num text-[34px] text-white sm:text-[40px]">{children}</div>
      <p className="eyebrow mt-2.5 text-[10px] text-white/70">{label}</p>
    </div>
  );
}

export function ClientDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const client = useApi<ClientRow & { login: string | null }>(`/api/clients/${id}`);
  const parcels = useApi<Paged<StaffParcel>>(`/api/parcels?clientId=${id}&pageSize=200`);
  const [editing, setEditing] = useState(false);
  useDocumentTitle(client.data ? `Клиент ${client.data.code}` : 'Клиент');
  const reloadAll = () => {
    client.reload();
    parcels.reload();
  };
  const actions = useParcelActions({ onChanged: reloadAll, onDeleted: reloadAll });

  if (client.error) {
    return (
      <Page>
        <PageHeader title="Клиент" back={{ to: '/app/clients', label: 'Клиенты' }} />
        <Card>
          <ErrorState message={client.error.status === 404 ? 'Клиент не найден.' : client.error.message} onRetry={client.error.status === 404 ? undefined : client.reload} />
        </Card>
      </Page>
    );
  }
  const c = client.data;
  if (!c) return <LoadingBlock />;

  const hero = (
    <HeroBand planet={false}>
      <div className="mx-auto max-w-[1400px] px-4 pt-8 pb-14 sm:px-6 lg:px-10 lg:pt-10">
        <Link to="/app/clients" className="group eyebrow inline-flex items-center gap-2 text-white/60 transition-colors hover:text-white">
          <ArrowLeft className="size-3.5 transition-transform duration-500 ease-out-expo group-hover:-translate-x-1" /> Клиенты
        </Link>
        <div className="mt-8 flex flex-wrap items-end justify-between gap-6">
          <div className="min-w-0">
            <p className="eyebrow reveal text-accent">{c.phone ?? 'Телефон не указан'}</p>
            <h1 className="headline mt-4 text-[44px] sm:text-[64px]">
              <span className="rise">{c.code}</span>
            </h1>
            <p className="reveal mt-3 text-lg text-white/75" style={{ '--d': '150ms' } as CSSProperties}>
              {c.name}
            </p>
          </div>
          <div className="reveal flex flex-wrap gap-2" style={{ '--d': '250ms' } as CSSProperties}>
            <Button variant="secondary" onClick={() => setEditing(true)}>
              <Pencil /> Изменить
            </Button>
            <Link to="/app/parcels/new" className={buttonClass('primary')}>
              <Plus /> Новая посылка
            </Link>
          </div>
        </div>
        <div className="mt-12 grid grid-cols-2 gap-y-8 md:grid-cols-4">
          <HeroStat i={0} label="Посылок">
            <CountUp value={c.parcelCount} />
          </HeroStat>
          <HeroStat i={1} label="В работе">
            <CountUp value={c.activeCount} />
          </HeroStat>
          <HeroStat i={2} label="Сумма доставки · расчёт">
            <span className="whitespace-nowrap">
              <CountUp value={c.costTotal} format={(n) => (n === c.costTotal ? formatSomAmount(n) : formatInt(n))} />
              <span className="ml-1.5 font-display text-sm font-medium tracking-[0.12em] text-white/60 uppercase">сом</span>
            </span>
          </HeroStat>
          <HeroStat i={3} label="Личный кабинет">
            {c.login ? (
              <span className="inline-flex items-center gap-2 text-[22px] font-normal text-success sm:text-[26px]">
                <KeyRound className="size-5" /> {c.login}
              </span>
            ) : (
              <span className="text-[22px] text-white/45 sm:text-[26px]">нет доступа</span>
            )}
          </HeroStat>
        </div>
        <p className="eyebrow mt-8 text-[10px] text-white/40">Регистрация {formatFull(c.createdAt)}</p>
      </div>
    </HeroBand>
  );

  return (
    <Page hero={hero}>
      <Reveal>
        <Card>
          <CardHeader title="Посылки клиента" />
          {parcels.error ? (
            <ErrorState message={parcels.error.message} onRetry={parcels.reload} />
          ) : parcels.data && parcels.data.items.length === 0 ? (
            <EmptyState title="У клиента пока нет посылок" />
          ) : (
            <ParcelsTable
              items={parcels.data?.items ?? []}
              loading={parcels.loading}
              hideClient
              canDelete={user?.role === 'admin'}
              onStatus={actions.openStatus}
              onDelete={actions.openDelete}
            />
          )}
        </Card>
      </Reveal>
      <ClientFormModal open={editing} existing={c} onClose={() => setEditing(false)} onSaved={() => client.reload()} />
      {actions.modals}
    </Page>
  );
}
