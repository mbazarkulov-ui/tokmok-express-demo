// Клиенты карго — раздел для сотрудников.
import { Router, type Request } from 'express';
import { z } from 'zod';
import { currentUser, hashPassword, requireStaff } from '../auth.ts';
import { all, get, run, tx } from '../db.ts';
import { HttpError, notFound } from '../errors.ts';
import { logActivity } from '../services/log.ts';
import { likeEscape } from './parcels.ts';
import { clientCreateSchema, clientUpdateSchema } from '../../shared/schemas.ts';
import type { ClientRow } from '../../shared/types.ts';

export const clientsRouter = Router();
clientsRouter.use(requireStaff);

const idParam = (req: Request) => z.coerce.number().int().positive().parse(req.params.id);

interface Row {
  id: number;
  code: string;
  name: string;
  phone: string | null;
  created_at: string;
  parcel_count: number;
  cost_total: number;
  active_count: number;
  has_account: number;
}

const CLIENT_SELECT = `
  SELECT c.id, c.code, c.name, c.phone, c.created_at,
         COUNT(p.id) AS parcel_count,
         COALESCE(SUM(p.cost), 0) AS cost_total,
         COALESCE(SUM(CASE WHEN p.status <> 'delivered' THEN 1 ELSE 0 END), 0) AS active_count,
         EXISTS (SELECT 1 FROM users u WHERE u.client_id = c.id) AS has_account
  FROM clients c LEFT JOIN parcels p ON p.client_id = c.id`;

const toClientRow = (r: Row): ClientRow => ({
  id: r.id,
  code: r.code,
  name: r.name,
  phone: r.phone,
  createdAt: r.created_at,
  parcelCount: r.parcel_count,
  costTotal: Math.round(r.cost_total * 100) / 100,
  activeCount: r.active_count,
  hasAccount: !!r.has_account,
});

clientsRouter.get('/', (req, res) => {
  const q = z.string().trim().max(60).optional().default('').parse(req.query.q);
  const rows = q
    ? all<Row>(
        `${CLIENT_SELECT} WHERE c.code LIKE ? ESCAPE '\\' OR c.name LIKE ? ESCAPE '\\' OR c.phone LIKE ? ESCAPE '\\'
         GROUP BY c.id ORDER BY c.code`,
        likeEscape(q),
        likeEscape(q),
        likeEscape(q),
      )
    : all<Row>(`${CLIENT_SELECT} GROUP BY c.id ORDER BY c.code`);
  res.json(rows.map(toClientRow));
});

clientsRouter.get('/:id', (req, res) => {
  const row = get<Row>(`${CLIENT_SELECT} WHERE c.id = ? GROUP BY c.id`, idParam(req));
  if (!row) throw notFound('Клиент не найден');
  const login = get<{ login: string }>('SELECT login FROM users WHERE client_id = ?', row.id);
  res.json({ ...toClientRow(row), login: login?.login ?? null });
});

clientsRouter.post('/', (req, res) => {
  const input = clientCreateSchema.parse(req.body ?? {});
  const actor = currentUser(req);
  const id = tx(() => {
    if (get('SELECT 1 FROM clients WHERE code = ?', input.code)) {
      throw new HttpError(409, 'Клиент с таким кодом уже есть', { code: 'Клиент с таким кодом уже есть' });
    }
    if (input.password && get('SELECT 1 FROM users WHERE login = ?', input.code)) {
      throw new HttpError(409, 'Логин с таким кодом уже занят', { code: 'Логин с таким кодом уже занят' });
    }
    const r = run('INSERT INTO clients(code, name, phone) VALUES (?, ?, ?)', input.code, input.name, input.phone || null);
    const clientId = Number(r.lastInsertRowid);
    if (input.password) {
      run(
        `INSERT INTO users(login, password_hash, role, name, client_id) VALUES (?, ?, 'client', ?, ?)`,
        input.code,
        hashPassword(input.password),
        input.name,
        clientId,
      );
    }
    logActivity(
      actor,
      'client.create',
      'client',
      clientId,
      `Добавлен клиент ${input.code} — ${input.name}${input.password ? ', открыт доступ в кабинет' : ''}`,
    );
    return clientId;
  });
  res.status(201).json({ id });
});

clientsRouter.put('/:id', (req, res) => {
  const id = idParam(req);
  const input = clientUpdateSchema.parse(req.body ?? {});
  const actor = currentUser(req);
  tx(() => {
    const cur = get<{ code: string; name: string; phone: string | null }>(
      'SELECT code, name, phone FROM clients WHERE id = ?',
      id,
    );
    if (!cur) throw notFound('Клиент не найден');
    const changes: string[] = [];
    if (cur.name !== input.name) changes.push('имя');
    if ((cur.phone ?? '') !== input.phone) changes.push('телефон');
    run('UPDATE clients SET name = ?, phone = ? WHERE id = ?', input.name, input.phone || null, id);
    run(`UPDATE users SET name = ? WHERE client_id = ?`, input.name, id);
    if (input.password) {
      const user = get<{ id: number }>('SELECT id FROM users WHERE client_id = ?', id);
      if (user) {
        run('UPDATE users SET password_hash = ? WHERE id = ?', hashPassword(input.password), user.id);
        run('DELETE FROM sessions WHERE user_id = ?', user.id);
        changes.push('пароль кабинета');
      } else {
        if (get('SELECT 1 FROM users WHERE login = ?', cur.code)) {
          throw new HttpError(409, 'Логин с таким кодом уже занят', { password: 'Логин с таким кодом уже занят' });
        }
        run(
          `INSERT INTO users(login, password_hash, role, name, client_id) VALUES (?, ?, 'client', ?, ?)`,
          cur.code,
          hashPassword(input.password),
          input.name,
          id,
        );
        changes.push('открыт доступ в кабинет');
      }
    }
    if (changes.length) logActivity(actor, 'client.update', 'client', id, `Изменён клиент ${cur.code}: ${changes.join(', ')}`);
  });
  res.json({ ok: true });
});
