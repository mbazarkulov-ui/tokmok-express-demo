import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { ChevronLeft, ChevronRight, Download, Plus, Search, SearchX, X } from 'lucide-react';
import { useApi, useDebounced, useDocumentTitle } from '../../lib/hooks.ts';
import { useAuth } from '../../lib/auth.tsx';
import { useParcelActions } from '../../lib/useParcelActions.tsx';
import { plural } from '../../lib/format.ts';
import { ParcelsTable } from '../../components/ParcelsTable.tsx';
import { Page } from '../../components/page.tsx';
import { Button, Card, EmptyState, ErrorState, Input, PageHeader, Select, buttonClass } from '../../components/ui.tsx';
import { STATUSES } from '../../../../shared/statuses.ts';
import type { Paged, StaffParcel } from '../../../../shared/types.ts';

const PAGE_SIZE = 25;

export function ParcelsPage() {
  useDocumentTitle('Посылки');
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const status = params.get('status') ?? '';
  const sort = params.get('sort') === 'old' ? 'old' : 'new';
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [q, setQ] = useState(params.get('q') ?? '');
  const dq = useDebounced(q.trim(), 300);

  const update = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!('page' in patch)) next.delete('page');
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if ((params.get('q') ?? '') !== dq) update({ q: dq });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dq]);

  const qs = new URLSearchParams({ q: dq, status, sort, page: String(page), pageSize: String(PAGE_SIZE) });
  const { data, error, loading, reload } = useApi<Paged<StaffParcel>>(`/api/parcels?${qs}`);
  const actions = useParcelActions({ onChanged: reload, onDeleted: reload });

  const filtered = !!(dq || status);
  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);
  const reset = () => {
    setQ('');
    setParams(new URLSearchParams(), { replace: true });
  };

  return (
    <Page>
      <PageHeader
        eyebrow="Учёт · склад"
        title="Посылки"
        subtitle={data ? `${total} ${plural(total, 'посылка', 'посылки', 'посылок')}${filtered ? ' по фильтру' : ' в системе'}` : '\u00a0'}
        actions={
          <>
            <a href="/api/export/parcels.csv" className={buttonClass('secondary')} download>
              <Download /> Экспорт CSV
            </a>
            <Link to="/app/parcels/new" className={buttonClass('primary')} data-testid="new-parcel">
              <Plus /> Новая посылка
            </Link>
          </>
        }
      />

      <Card className="reveal" data-section="parcels">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-subtle" />
            <Input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Трек-код, код клиента или имя"
              className="pr-10 pl-10 [&::-webkit-search-cancel-button]:hidden"
              aria-label="Поиск посылок"
              data-testid="parcel-search"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 animate-fade-in rounded-xs p-1 text-subtle hover:text-fg"
                aria-label="Очистить поиск"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <Select value={status} onChange={(e) => update({ status: e.target.value })} aria-label="Фильтр по статусу" className="sm:w-60" data-testid="status-filter">
              <option value="">Все статусы</option>
              {STATUSES.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </Select>
            <Select value={sort} onChange={(e) => update({ sort: e.target.value === 'old' ? 'old' : '' })} aria-label="Сортировка" className="sm:w-48">
              <option value="new">Сначала новые</option>
              <option value="old">Сначала старые</option>
            </Select>
          </div>
        </div>

        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : data && data.items.length === 0 && !loading ? (
          filtered ? (
            <EmptyState
              icon={<SearchX />}
              title="Ничего не найдено"
              text="Попробуйте изменить запрос или сбросить фильтр по статусу."
              action={
                <Button variant="secondary" size="sm" onClick={reset}>
                  Сбросить фильтры
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="Посылок пока нет"
              text="Добавьте первую посылку: трек-код, код клиента, вес и фото."
              action={
                <Link to="/app/parcels/new" className={buttonClass('primary', 'sm')}>
                  <Plus /> Новая посылка
                </Link>
              }
            />
          )
        ) : (
          <ParcelsTable
            key={(data?.items ?? []).map((x) => x.id).join(",")}
            items={data?.items ?? []}
            loading={loading}
            canDelete={user?.role === 'admin'}
            onStatus={actions.openStatus}
            onDelete={actions.openDelete}
          />
        )}

        {data && total > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-3.5">
            <span className="eyebrow text-[10px] text-subtle tabular-nums">
              {from}–{to} из {total}
            </span>
            {pages > 1 && (
              <div className="flex items-center gap-2">
                <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })} aria-label="Предыдущая страница">
                  <ChevronLeft />
                </Button>
                <span className="eyebrow px-1 text-[10px] text-muted tabular-nums">
                  {page} / {pages}
                </span>
                <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => update({ page: String(page + 1) })} aria-label="Следующая страница">
                  <ChevronRight />
                </Button>
              </div>
            )}
          </div>
        )}
      </Card>
      {actions.modals}
    </Page>
  );
}
