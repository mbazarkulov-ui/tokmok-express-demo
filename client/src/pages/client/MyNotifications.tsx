import { useNavigate } from 'react-router';
import type { CSSProperties } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { api, errorMessage } from '../../lib/api.ts';
import { useApi, useDocumentTitle } from '../../lib/hooks.ts';
import { formatDateTime } from '../../lib/format.ts';
import { useUnread } from '../../layouts/ClientLayout.tsx';
import { useToast } from '../../components/toast.tsx';
import { Page } from '../../components/page.tsx';
import { Button, Card, EmptyState, ErrorState, LoadingBlock, PageHeader, cx } from '../../components/ui.tsx';
import type { NotificationItem } from '../../../../shared/types.ts';

export function MyNotificationsPage() {
  useDocumentTitle('Уведомления');
  const navigate = useNavigate();
  const toast = useToast();
  const { refresh } = useUnread();
  const { data, error, reload, setData } = useApi<{ items: NotificationItem[]; unread: number }>('/api/my/notifications');

  const markAll = async () => {
    try {
      await api.post('/api/my/notifications/read-all');
      const now = new Date().toISOString();
      if (data) setData({ items: data.items.map((n) => ({ ...n, readAt: n.readAt ?? now })), unread: 0 });
      refresh();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const open = async (n: NotificationItem) => {
    if (!n.readAt) {
      api
        .post(`/api/my/notifications/${n.id}/read`)
        .then(refresh)
        .catch(() => {});
    }
    if (n.parcelId) navigate(`/my/parcels/${n.parcelId}`);
  };

  return (
    <Page narrow>
      <PageHeader
        eyebrow="Кабинет"
        title="Уведомления"
        subtitle="Изменения по вашим посылкам"
        actions={
          data && data.unread > 0 ? (
            <Button variant="secondary" size="sm" onClick={markAll}>
              <CheckCheck /> Прочитать все
            </Button>
          ) : undefined
        }
      />
      <Card className="reveal">
        {error ? (
          <ErrorState message={error.message} onRetry={reload} />
        ) : !data ? (
          <LoadingBlock />
        ) : data.items.length === 0 ? (
          <EmptyState icon={<Bell />} title="Уведомлений пока нет" text="Здесь появятся сообщения о смене статуса ваших посылок." />
        ) : (
          <ul className="divide-y divide-line" data-testid="my-notifications">
            {data.items.map((n, i) => (
              <li key={n.id} className="reveal-fade" style={{ '--i': i } as CSSProperties}>
                <button
                  type="button"
                  onClick={() => open(n)}
                  className={cx('group relative flex w-full gap-4 px-5 py-4 text-left transition-colors hover:bg-surface-2', !n.readAt && 'bg-accent-soft')}
                >
                  {!n.readAt && <span className="absolute inset-y-0 left-0 w-[2px] bg-accent" aria-hidden />}
                  <span className="relative mt-[7px] flex size-2 shrink-0" aria-hidden>
                    {!n.readAt && <span className="absolute inset-0 animate-pulse-ring rounded-full bg-accent" />}
                    <span className={cx('relative size-2 rounded-full', n.readAt ? 'bg-line-strong' : 'bg-accent')} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cx('text-[15px] text-fg', !n.readAt && 'font-semibold')}>{n.title}</p>
                    <p className="mt-0.5 text-sm text-muted">{n.body}</p>
                    <p className="mt-1.5 font-display text-[11px] tracking-wide text-subtle">{formatDateTime(n.createdAt)}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <p className="mt-5 text-center text-xs text-subtle">Уведомления показываются только в личном кабинете. SMS и мессенджеры не подключены.</p>
    </Page>
  );
}
