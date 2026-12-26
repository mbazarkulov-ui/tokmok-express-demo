// API посылок для сотрудников. Все маршруты доступны только ролям admin и staff.
import fs from 'node:fs';
import { Router, type Request } from 'express';
import { z } from 'zod';
import { currentUser, requireAdmin, requireStaff } from '../auth.ts';
import { all, get } from '../db.ts';
import { notFound } from '../errors.ts';
import { assertImageFile, photoUpload, removeUpload, uploadPath } from '../uploads.ts';
import {
  PARCEL_SELECT,
  changeStatus,
  createParcel,
  deleteParcel,
  getParcelRow,
  getStaffParcel,
  toStaffParcel,
  updateParcel,
  type ParcelRow,
} from '../services/parcels.ts';
import { parcelCreateSchema, parcelInputSchema, parcelListQuerySchema, statusChangeSchema } from '../../shared/schemas.ts';
import type { Paged, StaffParcel } from '../../shared/types.ts';

export const parcelsRouter = Router();
parcelsRouter.use(requireStaff);

const idParam = (req: Request) => z.coerce.number().int().positive().parse(req.params.id);

export const likeEscape = (s: string) => `%${s.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

parcelsRouter.get('/', (req, res) => {
  const q = parcelListQuerySchema.parse(req.query);
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (q.q) {
    where.push(`(p.track LIKE ? ESCAPE '\\' OR c.code LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\')`);
    const like = likeEscape(q.q);
    params.push(like, like, like);
  }
  if (q.status && q.status !== 'all') {
    where.push('p.status = ?');
    params.push(q.status);
  }
  if (q.clientId) {
    where.push('p.client_id = ?');
    params.push(q.clientId);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const order = q.sort === 'old' ? 'ASC' : 'DESC';
  const total = get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM parcels p JOIN clients c ON c.id = p.client_id ${whereSql}`,
    ...params,
  )!.n;
  const rows = all<ParcelRow>(
    `${PARCEL_SELECT} ${whereSql} ORDER BY p.created_at ${order}, p.id ${order} LIMIT ? OFFSET ?`,
    ...params,
    q.pageSize,
    (q.page - 1) * q.pageSize,
  );
  const body: Paged<StaffParcel> = { items: rows.map(toStaffParcel), total, page: q.page, pageSize: q.pageSize };
  res.json(body);
});

parcelsRouter.get('/:id', (req, res) => {
  res.json(getStaffParcel(idParam(req)));
});

parcelsRouter.post('/', photoUpload, (req, res) => {
  const file = req.file;
  try {
    if (file) assertImageFile(file);
    const input = parcelCreateSchema.parse(req.body ?? {});
    const id = createParcel(input, input.status, file?.filename ?? null, currentUser(req));
    res.status(201).json(getStaffParcel(id));
  } catch (err) {
    removeUpload(file?.filename);
    throw err;
  }
});

parcelsRouter.put('/:id', photoUpload, (req, res) => {
  const file = req.file;
  try {
    const id = idParam(req);
    if (file) assertImageFile(file);
    const input = parcelInputSchema.parse(req.body ?? {});
    const remove = req.body?.removePhoto === '1' || req.body?.removePhoto === 'true';
    updateParcel(id, input, { newFile: file?.filename ?? null, remove }, currentUser(req));
    res.json(getStaffParcel(id));
  } catch (err) {
    removeUpload(file?.filename);
    throw err;
  }
});

parcelsRouter.post('/:id/status', (req, res) => {
  const id = idParam(req);
  const input = statusChangeSchema.parse(req.body ?? {});
  changeStatus(id, input.status, input.comment, currentUser(req));
  res.json(getStaffParcel(id));
});

parcelsRouter.delete('/:id', requireAdmin, (req, res) => {
  deleteParcel(idParam(req), currentUser(req));
  res.status(204).end();
});

parcelsRouter.get('/:id/photo', (req, res) => {
  const row = getParcelRow(idParam(req));
  if (!row?.photo) throw notFound('Фото не найдено');
  const file = uploadPath(row.photo);
  if (!fs.existsSync(file)) throw notFound('Файл фото не найден');
  res.set('Cache-Control', 'private, max-age=86400');
  // Путь уже безопасен (берётся только имя файла). dotfiles: allow — иначе папка с точкой в пути (например, .data) даёт 404.
  res.sendFile(file, { dotfiles: 'allow' });
});
