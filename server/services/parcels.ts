// Бизнес-логика посылок: создание, изменение, смена статуса, удаление.
// Все операции записывают историю, уведомление клиенту и журнал действий в одной транзакции.
import { all, get, nowIso, run, tx } from '../db.ts';
import { HttpError, notFound } from '../errors.ts';
import { removeUpload } from '../uploads.ts';
import { logActivity, notifyClient } from './log.ts';
import { calcCost, formatKg, formatSom } from '../../shared/money.ts';
import { INITIAL_STATUS, statusDef, statusLabel, statusPhrase, type StatusKey } from '../../shared/statuses.ts';
import type { ParcelInput } from '../../shared/schemas.ts';
import type {
  ClientParcel,
  ClientParcelDetail,
  HistoryEntry,
  StaffParcel,
  StaffParcelDetail,
} from '../../shared/types.ts';

interface Actor {
  id: number;
  name: string;
}

export interface ParcelRow {
  id: number;
  track: string;
  client_id: number;
  client_code: string;
  client_name: string;
  weight: number;
  tariff: number;
  cost: number;
  status: StatusKey;
  description: string | null;
  internal_note: string | null;
  photo: string | null;
  created_at: string;
  updated_at: string;
  created_by_name: string | null;
}

export const PARCEL_SELECT = `
  SELECT p.id, p.track, p.client_id, c.code AS client_code, c.name AS client_name,
         p.weight, p.tariff, p.cost, p.status, p.description, p.internal_note, p.photo,
         p.created_at, p.updated_at, u.name AS created_by_name
  FROM parcels p
  JOIN clients c ON c.id = p.client_id
  LEFT JOIN users u ON u.id = p.created_by`;

const photoVersion = (photo: string) => photo.slice(0, 8);

export function toStaffParcel(r: ParcelRow): StaffParcel {
  return {
    id: r.id,
    track: r.track,
    clientId: r.client_id,
    clientCode: r.client_code,
    clientName: r.client_name,
    weight: r.weight,
    tariff: r.tariff,
    cost: r.cost,
    status: r.status,
    description: r.description,
    internalNote: r.internal_note,
    photoUrl: r.photo ? `/api/parcels/${r.id}/photo?v=${photoVersion(r.photo)}` : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    createdByName: r.created_by_name,
  };
}

/** Клиентское представление: без внутреннего примечания и данных сотрудников. */
export function toClientParcel(r: ParcelRow): ClientParcel {
  return {
    id: r.id,
    track: r.track,
    weight: r.weight,
    tariff: r.tariff,
    cost: r.cost,
    status: r.status,
    description: r.description,
    photoUrl: r.photo ? `/api/my/parcels/${r.id}/photo?v=${photoVersion(r.photo)}` : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

interface HistoryRow {
  id: number;
  old_status: StatusKey | null;
  new_status: StatusKey;
  comment: string | null;
  created_at: string;
  user_name: string | null;
}

function history(parcelId: number): HistoryRow[] {
  return all<HistoryRow>(
    `SELECT h.id, h.old_status, h.new_status, h.comment, h.created_at, u.name AS user_name
     FROM status_history h LEFT JOIN users u ON u.id = h.user_id
     WHERE h.parcel_id = ? ORDER BY h.created_at DESC, h.id DESC`,
    parcelId,
  );
}

export function getParcelRow(id: number): ParcelRow | undefined {
  return get<ParcelRow>(`${PARCEL_SELECT} WHERE p.id = ?`, id);
}

export function getStaffParcel(id: number): StaffParcelDetail {
  const row = getParcelRow(id);
  if (!row) throw notFound('Посылка не найдена');
  return {
    ...toStaffParcel(row),
    history: history(id).map(
      (h): HistoryEntry => ({
        id: h.id,
        oldStatus: h.old_status,
        newStatus: h.new_status,
        comment: h.comment,
        createdAt: h.created_at,
        userName: h.user_name,
      }),
    ),
  };
}

/** Посылка клиента. Чужая посылка неотличима от несуществующей (404). */
export function getClientParcel(id: number, clientId: number): ClientParcelDetail {
  const row = get<ParcelRow>(`${PARCEL_SELECT} WHERE p.id = ? AND p.client_id = ?`, id, clientId);
  if (!row) throw notFound('Посылка не найдена');
  return {
    ...toClientParcel(row),
    history: history(id).map(
      (h): HistoryEntry => ({
        id: h.id,
        oldStatus: h.old_status,
        newStatus: h.new_status,
        comment: h.comment,
        createdAt: h.created_at,
      }),
    ),
  };
}

function findClientId(code: string): number {
  const c = get<{ id: number }>('SELECT id FROM clients WHERE code = ?', code);
  if (!c) {
    throw new HttpError(400, `Клиент с кодом ${code} не найден`, {
      clientCode: `Клиент с кодом ${code} не найден. Добавьте его в разделе «Клиенты».`,
    });
  }
  return c.id;
}

function assertTrackFree(track: string, exceptId?: number): void {
  const p = get<{ id: number }>('SELECT id FROM parcels WHERE track = ?', track);
  if (p && p.id !== exceptId) {
    throw new HttpError(409, 'Посылка с таким трек-кодом уже есть', {
      track: 'Посылка с таким трек-кодом уже есть',
    });
  }
}

const statusNotice = (track: string, status: StatusKey, comment?: string | null) => {
  const def = statusDef(status);
  return {
    title: `Посылка ${track}: ${statusPhrase(status)}`,
    body: [def?.notify ?? statusLabel(status), comment?.trim()].filter(Boolean).join(' '),
  };
};

export function createParcel(
  input: ParcelInput,
  status: StatusKey | undefined,
  photo: string | null,
  actor: Actor,
): number {
  const initial = status ?? INITIAL_STATUS;
  return tx(() => {
    const clientId = findClientId(input.clientCode);
    assertTrackFree(input.track);
    const now = nowIso();
    const cost = calcCost(input.weight, input.tariff);
    const res = run(
      `INSERT INTO parcels(track, client_id, weight, tariff, cost, status, description, internal_note, photo, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      input.track,
      clientId,
      input.weight,
      input.tariff,
      cost,
      initial,
      input.description || null,
      input.internalNote || null,
      photo,
      actor.id,
      now,
      now,
    );
    const id = Number(res.lastInsertRowid);
    run(
      `INSERT INTO status_history(parcel_id, old_status, new_status, comment, user_id, created_at) VALUES (?, NULL, ?, ?, ?, ?)`,
      id,
      initial,
      'Посылка добавлена в систему',
      actor.id,
      now,
    );
    const n = statusNotice(input.track, initial);
    notifyClient(clientId, id, `Новая посылка ${input.track}`, n.body, now);
    logActivity(
      actor,
      'parcel.create',
      'parcel',
      id,
      `Добавлена посылка ${input.track} для ${input.clientCode}: ${formatKg(input.weight)} × ${formatSom(input.tariff)} = ${formatSom(cost)}`,
      now,
    );
    return id;
  });
}

export function updateParcel(
  id: number,
  input: ParcelInput,
  photo: { newFile: string | null; remove: boolean },
  actor: Actor,
): void {
  let oldPhotoToRemove: string | null = null;
  tx(() => {
    const cur = getParcelRow(id);
    if (!cur) throw notFound('Посылка не найдена');
    const clientId = findClientId(input.clientCode);
    assertTrackFree(input.track, id);
    const cost = calcCost(input.weight, input.tariff);

    const changes: string[] = [];
    if (cur.track !== input.track) changes.push(`трек-код ${cur.track} → ${input.track}`);
    if (cur.client_id !== clientId) changes.push(`клиент ${cur.client_code} → ${input.clientCode}`);
    if (cur.weight !== input.weight) changes.push(`вес ${formatKg(cur.weight)} → ${formatKg(input.weight)}`);
    if (cur.tariff !== input.tariff) changes.push(`тариф ${formatSom(cur.tariff)} → ${formatSom(input.tariff)}`);
    if (cur.cost !== cost) changes.push(`стоимость ${formatSom(cur.cost)} → ${formatSom(cost)}`);
    if ((cur.description ?? '') !== input.description) changes.push('описание');
    if ((cur.internal_note ?? '') !== input.internalNote) changes.push('внутреннее примечание');

    let nextPhoto = cur.photo;
    if (photo.newFile) {
      nextPhoto = photo.newFile;
      oldPhotoToRemove = cur.photo;
      changes.push(cur.photo ? 'фото заменено' : 'фото добавлено');
    } else if (photo.remove && cur.photo) {
      nextPhoto = null;
      oldPhotoToRemove = cur.photo;
      changes.push('фото удалено');
    }

    if (changes.length === 0) return;

    run(
      `UPDATE parcels SET track = ?, client_id = ?, weight = ?, tariff = ?, cost = ?, description = ?, internal_note = ?, photo = ?, updated_at = ?
       WHERE id = ?`,
      input.track,
      clientId,
      input.weight,
      input.tariff,
      cost,
      input.description || null,
      input.internalNote || null,
      nextPhoto,
      nowIso(),
      id,
    );
    logActivity(actor, 'parcel.update', 'parcel', id, `Изменена посылка ${input.track}: ${changes.join(', ')}`);
  });
  removeUpload(oldPhotoToRemove);
}

export function changeStatus(id: number, status: StatusKey, comment: string, actor: Actor): void {
  tx(() => {
    const cur = getParcelRow(id);
    if (!cur) throw notFound('Посылка не найдена');
    if (cur.status === status) {
      throw new HttpError(400, 'У посылки уже этот статус', { status: 'У посылки уже этот статус' });
    }
    const now = nowIso();
    run('UPDATE parcels SET status = ?, updated_at = ? WHERE id = ?', status, now, id);
    run(
      `INSERT INTO status_history(parcel_id, old_status, new_status, comment, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
      id,
      cur.status,
      status,
      comment || null,
      actor.id,
      now,
    );
    const n = statusNotice(cur.track, status, comment);
    notifyClient(cur.client_id, id, n.title, n.body, now);
    logActivity(
      actor,
      status === 'delivered' ? 'parcel.deliver' : 'parcel.status',
      'parcel',
      id,
      status === 'delivered'
        ? `Посылка ${cur.track} выдана клиенту ${cur.client_code}`
        : `Статус ${cur.track}: «${statusLabel(cur.status)}» → «${statusLabel(status)}»`,
      now,
    );
  });
}

export function deleteParcel(id: number, actor: Actor): void {
  const cur = getParcelRow(id);
  if (!cur) throw notFound('Посылка не найдена');
  tx(() => {
    run('DELETE FROM parcels WHERE id = ?', id);
    logActivity(
      actor,
      'parcel.delete',
      'parcel',
      id,
      `Удалена посылка ${cur.track} (${cur.client_code}, ${formatKg(cur.weight)}, ${formatSom(cur.cost)})`,
    );
  });
  removeUpload(cur.photo);
}
