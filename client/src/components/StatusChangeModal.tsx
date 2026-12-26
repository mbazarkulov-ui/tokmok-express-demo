import { useEffect, useState, type CSSProperties } from 'react';
import { Modal } from './modal.tsx';
import { Button, Field, Textarea, cx } from './ui.tsx';
import { STATUS_TONE } from './status.tsx';
import { useToast } from './toast.tsx';
import { api, ApiError, errorMessage } from '../lib/api.ts';
import { STATUSES, statusIndex, statusLabel, type StatusKey } from '../../../shared/statuses.ts';
import type { StaffParcelDetail } from '../../../shared/types.ts';

interface Props {
  parcel: { id: number; track: string; status: StatusKey } | null;
  onClose: () => void;
  onChanged: (p: StaffParcelDetail) => void;
}

/** Смена статуса посылки с необязательным комментарием для клиента. */
export function StatusChangeModal({ parcel, onClose, onChanged }: Props) {
  const toast = useToast();
  const [status, setStatus] = useState<StatusKey | ''>('');
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!parcel) return;
    const next = STATUSES[Math.min(statusIndex(parcel.status) + 1, STATUSES.length - 1)].key;
    setStatus(next === parcel.status ? '' : next);
    setComment('');
    setError('');
  }, [parcel]);

  const submit = async () => {
    if (!parcel) return;
    if (!status) {
      setError('Выберите новый статус');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updated = await api.post<StaffParcelDetail>(`/api/parcels/${parcel.id}/status`, { status, comment });
      toast.success(`Статус ${parcel.track}: «${statusLabel(status)}». Клиент получит уведомление в кабинете.`);
      onChanged(updated);
      onClose();
    } catch (err) {
      const msg = err instanceof ApiError && err.fields?.status ? err.fields.status : errorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const current = parcel ? statusIndex(parcel.status) : -1;

  return (
    <Modal
      open={!!parcel}
      onClose={onClose}
      title={parcel ? `Статус ${parcel.track}` : ''}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Отмена
          </Button>
          <Button onClick={submit} loading={saving} data-testid="status-submit">
            Сохранить статус
          </Button>
        </>
      }
    >
      {parcel && (
        <div className="space-y-6">
          <fieldset>
            <legend className="eyebrow mb-3 text-muted">Новый этап пути</legend>
            <div className="relative">
              <span className="absolute top-4 bottom-4 left-[19px] w-px bg-line" aria-hidden />
              {STATUSES.map((s, i) => {
                const isCurrent = s.key === parcel.status;
                const checked = status === s.key;
                return (
                  <label
                    key={s.key}
                    className={cx(
                      'reveal-fade relative flex cursor-pointer items-center gap-3.5 rounded-xs border px-3 py-2.5 text-sm transition-[border-color,background-color] duration-300',
                      checked ? 'border-fg bg-surface-2' : 'border-transparent hover:bg-surface-2',
                      isCurrent && 'cursor-default',
                    )}
                    style={{ '--i': i } as CSSProperties}
                  >
                    <input
                      type="radio"
                      name="status"
                      value={s.key}
                      checked={checked}
                      disabled={isCurrent}
                      onChange={() => setStatus(s.key)}
                      className="relative z-10 size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-line-strong bg-surface transition-[border-width,border-color] duration-200 checked:border-[5px] checked:border-fg disabled:cursor-default disabled:border-[5px] disabled:border-subtle/50"
                    />
                    <span className={cx('size-1.5 shrink-0 rounded-full', STATUS_TONE[s.key].dot)} aria-hidden />
                    <span className={cx('flex-1', i < current ? 'text-subtle' : 'text-fg', checked && 'font-medium')}>
                      <span className="mr-2 font-display text-xs tracking-[0.12em] text-subtle tabular-nums">0{i + 1}</span>
                      {s.label}
                    </span>
                    {isCurrent && <span className="eyebrow text-[9.5px] text-accent">Сейчас</span>}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <Field label="Комментарий для клиента" htmlFor="status-comment" hint="Необязательно. Клиент увидит комментарий в истории посылки.">
            <Textarea id="status-comment" rows={2} maxLength={300} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Например: можно забрать после 14:00" />
          </Field>
          {error && (
            <p className="animate-fade-in border-l-2 border-danger bg-danger-soft px-3 py-2 text-sm text-fg" role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </Modal>
  );
}
