// Личный кабинет клиента. Каждый запрос фильтруется по client_id из серверной сессии,
// поэтому подмена ID в адресе не даёт доступа к чужим посылкам.
import fs from 'node:fs';
import { Router, type Request } from 'express';
import { z } from 'zod';
import { currentUser, requireClient } from '../auth.ts';
import { all, get, nowIso, run } from '../db.ts';
import { notFound } from '../errors.ts';
import { uploadPath } from '../uploads.ts';
import { PARCEL_SELECT, getClientParcel, toClientParcel, type ParcelRow } from '../services/parcels.ts';
import type { NotificationItem } from '../../shared/types.ts';

export const myRouter = Router();
myRouter.use(requireClient);

const idParam = (req: Request) => z.coerce.number().int().positive().parse(req.params.id);
const clientIdOf = (req: Request) => currentUser(req).clientId!;

myRouter.get('/profile', (req, res) => {
  const c = get<{ code: string; name: string; phone: string | null; created_at: string }>(
    'SELECT code, name, phone, created_at FROM clients WHERE id = ?',
    clientIdOf(req),
  );
  if (!c) throw notFound('Клиент не найден');
  res.json({ code: c.code, name: c.name, phone: c.phone, createdAt: c.created_at });
});

myRouter.get('/parcels', (req, res) => {
  const rows = all<ParcelRow>(
    `${PARCEL_SELECT} WHERE p.client_id = ? ORDER BY p.created_at DESC, p.id DESC`,
    clientIdOf(req),
  );
  res.json(rows.map(toClientParcel));
});

myRouter.get('/parcels/:id', (req, res) => {
  res.json(getClientParcel(idParam(req), clientIdOf(req)));
});

myRouter.get('/parcels/:id/photo', (req, res) => {
  const row = get<{ photo: string | null }>(
    'SELECT photo FROM parcels WHERE id = ? AND client_id = ?',
    idParam(req),
    clientIdOf(req),
  );
  if (!row?.photo) throw notFound('Фото не найдено');
  const file = uploadPath(row.photo);
  if (!fs.existsSync(file)) throw notFound('Файл фото не найден');
  res.set('Cache-Control', 'private, max-age=86400');
  // Путь уже безопасен (берётся только имя файла). dotfiles: allow — иначе папка с точкой в пути (например, .data) даёт 404.
  res.sendFile(file, { dotfiles: 'allow' });
});

interface NotifRow {
  id: number;
  parcel_id: number | null;
  track: string | null;
  title: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

myRouter.get('/notifications', (req, res) => {
  const rows = all<NotifRow>(
    `SELECT n.id, n.parcel_id, p.track, n.title, n.body, n.read_at, n.created_at
     FROM notifications n LEFT JOIN parcels p ON p.id = n.parcel_id
     WHERE n.client_id = ? ORDER BY n.created_at DESC, n.id DESC LIMIT 100`,
    clientIdOf(req),
  );
  const items: NotificationItem[] = rows.map((r) => ({
    id: r.id,
    parcelId: r.parcel_id,
    track: r.track,
    title: r.title,
    body: r.body,
    readAt: r.read_at,
    createdAt: r.created_at,
  }));
  const unread = get<{ n: number }>(
    'SELECT COUNT(*) AS n FROM notifications WHERE client_id = ? AND read_at IS NULL',
    clientIdOf(req),
  )!.n;
  res.json({ items, unread });
});

myRouter.post('/notifications/read-all', (req, res) => {
  run('UPDATE notifications SET read_at = ? WHERE client_id = ? AND read_at IS NULL', nowIso(), clientIdOf(req));
  res.json({ ok: true });
});

myRouter.post('/notifications/:id/read', (req, res) => {
  const r = run(
    'UPDATE notifications SET read_at = COALESCE(read_at, ?) WHERE id = ? AND client_id = ?',
    nowIso(),
    idParam(req),
    clientIdOf(req),
  );
  if (Number(r.changes) === 0) throw notFound('Уведомление не найдено');
  res.json({ ok: true });
});
