import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router';
import { Bell, Info } from 'lucide-react';
import { useApi, useDocumentTitle } from '../../lib/hooks.ts';
import { formatDateTime } from '../../lib/format.ts';
import { Page } from '../../components/page.tsx';
import { Card, EmptyState, ErrorState, LoadingBlock, Notice, PageHeader, Segmented, cx } from '../../components/ui.tsx';
import type { NotificationItem } from '../../../../shared/types.ts';

export function NotificationsPage() {
  useDocumentTitle('Уведомления');
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const { data, error, reload } = useApi<{ items: NotificationItem[]; total: number; unread: number }>(
    `/api/notifications${filter === 'unread' ? '?unread=1' : ''}`,
  );

  return (
    <Page>
      <PageHeader eyebrow="Кабинеты клиентов" title="Уведомления" subtitle="Что клиенты видят в своём кабинете после изменений по посылкам" />
      <div className="reveal mb-6">
        <Notice icon={<Info />}>
          Это внутренние уведомления в личном кабинете клиента. WhatsApp, SMS и Telegram в DEMO не подключены — для этого нужны отдельное согласование и доступ к API.
        </Notice>
      </div>
      <Card className="reveal">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-4 sm:p-5">
          <Segmented
            label="Фильтр уведомлений"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: `Все${data ? ` · ${data.total}` : ''}` },
              { value: 'unread', label: `Не прочитаны${data ? ` · ${data.unread}` : ''}` },
            ]}
          />
        </div>
        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : !data ? (
          <LoadingBlock />
        ) : data.items.length === 0 ? (
          <EmptyState icon={<Bell />} title={filter === 'unread' ? 'Все уведомления прочитаны' : 'Уведомлений пока нет'} />
        ) : (
          <ul key={filter} className="divide-y divide-line">
            {data.items.map((n, i) => (
              <li key={n.id} className="reveal-fade flex gap-4 px-5 py-4 sm:px-6" style={{ '--i': i } as CSSProperties}>
                <span className="relative mt-[7px] flex size-2 shrink-0" aria-hidden>
                  {!n.readAt && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-accent" />}
                  <span className={cx('relative size-2 rounded-full', n.readAt ? 'bg-line-strong' : 'bg-accent')} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <p className="text-[15px] font-medium text-fg">{n.title}</p>
                    <span className="font-display text-xs tracking-wide text-subtle">{formatDateTime(n.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-muted">{n.body}</p>
                  <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    <span className="font-display font-semibold tracking-[0.08em] text-fg">{n.clientCode}</span>
                    <span className="text-muted">{n.clientName}</span>
                    {n.parcelId && (
                      <Link to={`/app/parcels/${n.parcelId}`} className="eyebrow text-[10px] text-accent transition-colors hover:text-accent-strong">
                        открыть посылку →
                      </Link>
                    )}
                    <span className={cx('eyebrow text-[10px]', n.readAt ? 'text-subtle' : 'text-accent')}>{n.readAt ? 'прочитано' : 'не прочитано'}</span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Page>
  );
}
