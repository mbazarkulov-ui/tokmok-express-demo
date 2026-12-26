import { useEffect, useState, type CSSProperties } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { KeyRound, Plus, Search, SearchX } from 'lucide-react';
import { useApi, useDebounced, useDocumentTitle } from '../../lib/hooks.ts';
import { formatDate, plural } from '../../lib/format.ts';
import { ClientFormModal } from '../../components/ClientFormModal.tsx';
import { Page } from '../../components/page.tsx';
import { Button, Card, EmptyState, ErrorState, Input, PageHeader, Skeleton, cx } from '../../components/ui.tsx';
import { formatSom } from '../../../../shared/money.ts';
import type { ClientRow } from '../../../../shared/types.ts';

const th = 'eyebrow h-11 px-3 text-left align-middle text-[10px] font-semibold text-subtle';

export function ClientsPage() {
  useDocumentTitle('Клиенты');
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState('');
  const dq = useDebounced(q.trim(), 250);
  const [creating, setCreating] = useState(false);
  const { data, error, loading, reload } = useApi<ClientRow[]>(`/api/clients${dq ? `?q=${encodeURIComponent(dq)}` : ''}`);

  useEffect(() => {
    if (params.get('new') === '1') {
      setCreating(true);
      setParams(new URLSearchParams(), { replace: true });
    }
  }, [params, setParams]);

  return (
    <Page>
      <PageHeader
        eyebrow="База клиентов"
        title="Клиенты"
        subtitle={data ? `${data.length} ${plural(data.length, 'клиент', 'клиента', 'клиентов')}${dq ? ' по запросу' : ''}` : '\u00a0'}
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus /> Новый клиент
          </Button>
        }
      />
      <Card className="reveal">
        <div className="border-b border-line p-4 sm:p-5">
          <div className="relative max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />
            <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Код, имя или телефон" className="pl-10" aria-label="Поиск клиентов" />
          </div>
        </div>
        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : !data ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : data.length === 0 ? (
          dq ? (
            <EmptyState icon={<SearchX />} title="Никого не нашли" text="Проверьте код или имя клиента." />
          ) : (
            <EmptyState
              title="Клиентов пока нет"
              action={
                <Button size="sm" onClick={() => setCreating(true)}>
                  Добавить клиента
                </Button>
              }
            />
          )
        ) : (
          <div key={data.map((c) => c.id).join(',')} className={cx('transition-opacity duration-300', loading && 'opacity-50')}>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line">
                    <th className={cx(th, 'pl-5')}>Код</th>
                    <th className={th}>Имя / название</th>
                    <th className={th}>Телефон</th>
                    <th className={cx(th, 'text-right')}>Посылок</th>
                    <th className={cx(th, 'text-right')}>Сумма доставки</th>
                    <th className={th}>Кабинет</th>
                    <th className={cx(th, 'pr-5')}>Регистрация</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((c, i) => (
                    <tr
                      key={c.id}
                      onClick={() => navigate(`/app/clients/${c.id}`)}
                      className="group reveal-fade cursor-pointer border-b border-line transition-colors duration-300 last:border-b-0 hover:bg-surface-2"
                      style={{ '--i': i } as CSSProperties}
                    >
                      <td className="py-4 pr-3 pl-5 font-display text-base font-semibold tracking-[0.06em] text-fg transition-shadow duration-300 group-hover:shadow-[inset_2px_0_0_var(--fg)]">
                        {c.code}
                      </td>
                      <td className="px-3 py-4 text-fg">{c.name}</td>
                      <td className="px-3 py-4 font-display text-[15px] whitespace-nowrap text-muted tabular-nums">{c.phone ?? '—'}</td>
                      <td className="px-3 py-4 text-right font-display text-[15px] text-fg tabular-nums">
                        {c.parcelCount}
                        {c.activeCount > 0 && <span className="ml-1.5 font-sans text-xs text-subtle">({c.activeCount} в работе)</span>}
                      </td>
                      <td className="px-3 py-4 text-right font-display text-[15px] font-semibold whitespace-nowrap text-fg tabular-nums">{formatSom(c.costTotal)}</td>
                      <td className="px-3 py-4">
                        {c.hasAccount ? (
                          <span className="eyebrow inline-flex items-center gap-1.5 text-[10px] text-success">
                            <KeyRound className="size-3.5" /> Есть доступ
                          </span>
                        ) : (
                          <span className="eyebrow text-[10px] text-subtle">Нет</span>
                        )}
                      </td>
                      <td className="py-4 pr-5 pl-3 font-display text-[13px] whitespace-nowrap text-muted">{formatDate(c.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-line md:hidden">
              {data.map((c, i) => (
                <li
                  key={c.id}
                  onClick={() => navigate(`/app/clients/${c.id}`)}
                  className="reveal-fade px-4 py-4 transition-colors active:bg-surface-2"
                  style={{ '--i': i } as CSSProperties}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-base font-semibold tracking-[0.06em] text-fg">{c.code}</span>
                    <span className="font-display text-[15px] font-semibold text-fg tabular-nums">{formatSom(c.costTotal)}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-fg">{c.name}</p>
                  <p className="mt-1 text-xs text-muted">
                    {c.parcelCount} {plural(c.parcelCount, 'посылка', 'посылки', 'посылок')} · {c.phone ?? 'без телефона'}
                    {c.hasAccount && <span className="text-success"> · есть кабинет</span>}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
      <ClientFormModal open={creating} existing={null} onClose={() => setCreating(false)} onSaved={(id) => navigate(`/app/clients/${id}`)} />
    </Page>
  );
}
