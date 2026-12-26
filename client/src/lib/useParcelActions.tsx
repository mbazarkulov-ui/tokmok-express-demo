// Общие действия над посылкой (смена статуса, удаление) с модальными окнами.
import { useState } from 'react';
import { ConfirmDialog } from '../components/modal.tsx';
import { StatusChangeModal } from '../components/StatusChangeModal.tsx';
import { useToast } from '../components/toast.tsx';
import { api, errorMessage } from './api.ts';
import { formatKg } from '../../../shared/money.ts';
import type { StatusKey } from '../../../shared/statuses.ts';
import type { StaffParcelDetail } from '../../../shared/types.ts';

interface ParcelRef {
  id: number;
  track: string;
  status: StatusKey;
  clientCode: string;
  weight: number;
}

export function useParcelActions(opts: { onChanged: (p?: StaffParcelDetail) => void; onDeleted: (p: ParcelRef) => void }) {
  const toast = useToast();
  const [statusFor, setStatusFor] = useState<ParcelRef | null>(null);
  const [deleteFor, setDeleteFor] = useState<ParcelRef | null>(null);
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = async () => {
    if (!deleteFor) return;
    setDeleting(true);
    try {
      await api.del(`/api/parcels/${deleteFor.id}`);
      toast.success(`Посылка ${deleteFor.track} удалена`);
      const p = deleteFor;
      setDeleteFor(null);
      opts.onDeleted(p);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const modals = (
    <>
      <StatusChangeModal parcel={statusFor} onClose={() => setStatusFor(null)} onChanged={(p) => opts.onChanged(p)} />
      <ConfirmDialog
        open={!!deleteFor}
        title="Удалить посылку?"
        text={
          deleteFor && (
            <>
              Посылка <b className="font-mono text-fg">{deleteFor.track}</b> ({deleteFor.clientCode}, {formatKg(deleteFor.weight)}) будет удалена
              вместе с фото, историей статусов и уведомлениями клиента. Действие нельзя отменить.
            </>
          )
        }
        onCancel={() => setDeleteFor(null)}
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </>
  );

  return {
    openStatus: (p: ParcelRef) => setStatusFor({ id: p.id, track: p.track, status: p.status, clientCode: p.clientCode, weight: p.weight }),
    openDelete: (p: ParcelRef) => setDeleteFor({ id: p.id, track: p.track, status: p.status, clientCode: p.clientCode, weight: p.weight }),
    modals,
  };
}
