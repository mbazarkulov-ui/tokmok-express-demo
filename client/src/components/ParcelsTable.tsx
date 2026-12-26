import { useNavigate } from 'react-router';
import { Link } from 'react-router';
import type { CSSProperties } from 'react';
import { ArrowRightLeft, Pencil, Trash2 } from 'lucide-react';
import { StatusBadge } from './status.tsx';
import { PhotoThumb } from './photo.tsx';
import { IconButton, Skeleton, cx } from './ui.tsx';
import { formatDate, formatTime } from '../lib/format.ts';
import { formatKg, formatSom } from '../../../shared/money.ts';
import type { StaffParcel } from '../../../shared/types.ts';

interface Props {
  items: StaffParcel[];
  loading?: boolean;
  canDelete: boolean;
  hideClient?: boolean;
  onStatus: (p: StaffParcel) => void;
  onDelete: (p: StaffParcel) => void;
}

const th = 'eyebrow h-11 px-3 text-left align-middle text-[10px] font-semibold text-subtle';

/** Таблица посылок для сотрудника: на ноутбуке — таблица-«спецификация», на телефоне — карточки. */
export function ParcelsTable({ items, loading, canDelete, hideClient, onStatus, onDelete }: Props) {
  const navigate = useNavigate();

  if (loading && items.length === 0) {
    return (
      <div className="divide-y divide-line">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-5 py-4">
            <Skeleton className="size-11" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="ml-auto h-4 w-24" />
            <Skeleton className="h-6 w-32" />
          </div>
        ))}
      </div>
    );
  }

  const actions = (p: StaffParcel) => (
    <div className="flex items-center justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
      <IconButton label="Сменить статус" onClick={() => onStatus(p)} data-action="status">
        <ArrowRightLeft />
      </IconButton>
      <IconButton label="Изменить" onClick={() => navigate(`/app/parcels/${p.id}/edit`)} data-action="edit">
        <Pencil />
      </IconButton>
      {canDelete && (
        <IconButton label="Удалить" onClick={() => onDelete(p)} className="hover:bg-danger-soft hover:text-danger" data-action="delete">
          <Trash2 />
        </IconButton>
      )}
    </div>
  );

  return (
    <div className={cx('transition-opacity duration-300', loading && 'opacity-50')}>
      {/* Ноутбук */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line">
              <th className={cx(th, 'pl-5')}>Трек-код</th>
              {!hideClient && <th className={th}>Клиент</th>}
              <th className={cx(th, 'text-right')}>Вес</th>
              <th className={cx(th, 'text-right')}>Тариф</th>
              <th className={cx(th, 'text-right')}>Стоимость</th>
              <th className={th}>Статус</th>
              <th className={th}>Добавлена</th>
              <th className={cx(th, 'pr-4 text-right')}>
                <span className="sr-only">Действия</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((p, i) => (
              <tr
                key={p.id}
                onClick={() => navigate(`/app/parcels/${p.id}`)}
                className="group reveal-fade cursor-pointer border-b border-line transition-colors duration-300 last:border-b-0 hover:bg-surface-2"
                style={{ '--i': i } as CSSProperties}
                data-track={p.track}
              >
                <td className="py-3 pr-3 pl-5 transition-shadow duration-300 group-hover:shadow-[inset_2px_0_0_var(--fg)]">
                  <div className="flex items-center gap-3.5">
                    <PhotoThumb src={p.photoUrl} alt="" className="size-11 shrink-0 rounded-xs" />
                    <Link
                      to={`/app/parcels/${p.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="font-mono text-[13px] font-medium text-fg transition-colors hover:text-accent"
                    >
                      {p.track}
                    </Link>
                  </div>
                </td>
                {!hideClient && (
                  <td className="px-3 py-3">
                    <div className="font-display text-[15px] font-semibold tracking-[0.06em] text-fg">{p.clientCode}</div>
                    <div className="max-w-[200px] truncate text-xs text-muted">{p.clientName}</div>
                  </td>
                )}
                <td className="px-3 py-3 text-right font-display text-[15px] whitespace-nowrap text-fg tabular-nums">{formatKg(p.weight)}</td>
                <td className="px-3 py-3 text-right font-display text-[15px] whitespace-nowrap text-subtle tabular-nums">{formatSom(p.tariff)}/кг</td>
                <td className="px-3 py-3 text-right font-display text-[15px] font-semibold whitespace-nowrap text-fg tabular-nums">{formatSom(p.cost)}</td>
                <td className="px-3 py-3">
                  <StatusBadge status={p.status} />
                </td>
                <td className="px-3 py-3 font-display text-[13px] whitespace-nowrap text-muted tabular-nums">
                  {formatDate(p.createdAt)}
                  <span className="ml-1.5 text-subtle">{formatTime(p.createdAt)}</span>
                </td>
                <td className="py-3 pr-4 pl-3 opacity-60 transition-opacity duration-300 group-hover:opacity-100">{actions(p)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Телефон */}
      <ul className="divide-y divide-line md:hidden">
        {items.map((p, i) => (
          <li
            key={p.id}
            className="reveal-fade flex gap-3.5 px-4 py-4 transition-colors active:bg-surface-2"
            style={{ '--i': i } as CSSProperties}
            onClick={() => navigate(`/app/parcels/${p.id}`)}
            data-track={p.track}
          >
            <PhotoThumb src={p.photoUrl} alt="" className="size-16 shrink-0 rounded-xs" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <span className="truncate font-mono text-[13px] font-medium text-fg">{p.track}</span>
                <span className="font-display text-[15px] font-semibold whitespace-nowrap text-fg tabular-nums">{formatSom(p.cost)}</span>
              </div>
              <div className="mt-1 text-xs text-muted">
                {hideClient ? '' : `${p.clientCode} · `}
                {formatKg(p.weight)} · {formatDate(p.createdAt)}
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <StatusBadge status={p.status} short />
                {actions(p)}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
