import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { ArrowRightLeft, CircleCheck, History, PackagePlus, PencilLine, Settings, Trash2, UserPlus, UserPen } from 'lucide-react';
import type { ReactNode } from 'react';
import { useApi, useDocumentTitle } from '../../lib/hooks.ts';
import { formatDate, formatTime } from '../../lib/format.ts';
import { Page } from '../../components/page.tsx';
import { Card, EmptyState, ErrorState, LoadingBlock, PageHeader, Segmented, cx } from '../../components/ui.tsx';
import type { ActivityItem } from '../../../../shared/types.ts';

const ICONS: Record<string, { icon: ReactNode; tone: string; label: string }> = {
  'parcel.create': { icon: <PackagePlus />, tone: 'text-accent border-accent/40', label: 'Создание посылки' },
  'parcel.update': { icon: <PencilLine />, tone: 'text-muted border-line-strong', label: 'Изменение данных' },
  'parcel.status': { icon: <ArrowRightLeft />, tone: 'text-blue-600 border-blue-500/40 dark:text-blue-300', label: 'Смена статуса' },
  'parcel.deliver': { icon: <CircleCheck />, tone: 'text-success border-success/40', label: 'Выдача посылки' },
  'parcel.delete': { icon: <Trash2 />, tone: 'text-danger border-danger/40', label: 'Удаление посылки' },
  'client.create': { icon: <UserPlus />, tone: 'text-teal-600 border-teal-500/40 dark:text-teal-300', label: 'Новый клиент' },
  'client.update': { icon: <UserPen />, tone: 'text-teal-600 border-teal-500/40 dark:text-teal-300', label: 'Изменение клиента' },
  'settings.update': { icon: <Settings />, tone: 'text-warn border-warn/40', label: 'Настройки' },
};

type Filter = 'all' | 'parcel' | 'status' | 'client' | 'settings';

export function ActivityPage() {
  useDocumentTitle('Журнал действий');
  const [type, setType] = useState<Filter>('all');
  const { data, error, reload } = useApi<ActivityItem[]>(`/api/activity?type=${type}`);

  return (
    <Page>
      <PageHeader eyebrow="Бортовой журнал" title="Журнал действий" subtitle="Кто, что и когда сделал в системе — последние 200 записей" />
      <Card className="reveal">
        <div className="border-b border-line p-4 sm:p-5">
          <Segmented
            label="Тип действий"
            value={type}
            onChange={setType}
            options={[
              { value: 'all', label: 'Все' },
              { value: 'parcel', label: 'Посылки' },
              { value: 'status', label: 'Статусы и выдача' },
              { value: 'client', label: 'Клиенты' },
              { value: 'settings', label: 'Настройки' },
            ]}
          />
        </div>
        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : !data ? (
          <LoadingBlock />
        ) : data.length === 0 ? (
          <EmptyState icon={<History />} title="Записей нет" />
        ) : (
          <ol key={type} className="relative px-5 py-3 sm:px-6">
            {data.map((a, i) => {
              const meta = ICONS[a.action] ?? { icon: <History />, tone: 'text-muted border-line-strong', label: a.action };
              const link =
                a.entity === 'parcel' && a.action !== 'parcel.delete' && a.entityId
                  ? `/app/parcels/${a.entityId}`
                  : a.entity === 'client' && a.entityId
                    ? `/app/clients/${a.entityId}`
                    : null;
              return (
                <li key={a.id} className="reveal-fade relative grid grid-cols-[34px_minmax(0,1fr)] gap-x-4 py-3 sm:grid-cols-[92px_34px_minmax(0,1fr)]" style={{ '--i': i } as CSSProperties}>
                  <div className="hidden pt-1.5 text-right font-display tabular-nums sm:block">
                    <p className="text-[13px] text-fg">{formatTime(a.createdAt)}</p>
                    <p className="text-[11px] tracking-wide text-subtle">{formatDate(a.createdAt)}</p>
                  </div>
                  <div className="relative flex justify-center">
                    {i < data.length - 1 && <span className="absolute top-9 -bottom-3 w-px bg-line" aria-hidden />}
                    <span className={cx('relative flex size-[34px] items-center justify-center rounded-full border bg-surface [&_svg]:size-4', meta.tone)} title={meta.label}>
                      {meta.icon}
                    </span>
                  </div>
                  <div className="min-w-0 pt-1">
                    <p className="text-sm text-fg">
                      {link ? (
                        <Link to={link} className="transition-colors hover:text-accent">
                          {a.summary}
                        </Link>
                      ) : (
                        a.summary
                      )}
                    </p>
                    <p className="mt-1 text-xs text-subtle">
                      <span className="eyebrow text-[9.5px] text-muted">{meta.label}</span>
                      <span className="sm:hidden">
                        {' '}
                        · {formatDate(a.createdAt)} {formatTime(a.createdAt)}
                      </span>{' '}
                      · {a.userName ?? 'система'}
                    </p>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>
    </Page>
  );
}
