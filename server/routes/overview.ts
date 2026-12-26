// Сводка, аналитика, журнал, уведомления, настройки и экспорт — для сотрудников.
// Все показатели считаются запросами к базе.
import { Router } from 'express';
import { z } from 'zod';
import { currentUser, requireAdmin, requireStaff } from '../auth.ts';
import { config } from '../config.ts';
import { all, get, run } from '../db.ts';
import { logActivity } from '../services/log.ts';
import { PARCEL_SELECT, toStaffParcel, type ParcelRow } from '../services/parcels.ts';
import { settingsSchema } from '../../shared/schemas.ts';
import { STATUSES, STATUS_GROUPS, statusLabel, type StatusKey } from '../../shared/statuses.ts';
import { formatSom } from '../../shared/money.ts';
import type {
  ActivityItem,
  AnalyticsData,
  DashboardData,
  NotificationItem,
  Settings,
  StatusChangeItem,
} from '../../shared/types.ts';

export const overviewRouter = Router();
overviewRouter.use(requireStaff);

const round2 = (v: number) => Math.round((v || 0) * 100) / 100;

function statusBreakdown(where = '', ...params: string[]) {
  const rows = all<{ status: StatusKey; count: number; cost: number; weight: number }>(
    `SELECT status, COUNT(*) AS count, COALESCE(SUM(cost),0) AS cost, COALESCE(SUM(weight),0) AS weight
     FROM parcels ${where} GROUP BY status`,
    ...params,
  );
  const map = new Map(rows.map((r) => [r.status, r]));
  return STATUSES.map((s) => {
    const r = map.get(s.key);
    return { status: s.key, count: r?.count ?? 0, cost: round2(r?.cost ?? 0), weight: round2(r?.weight ?? 0) };
  });
}

export function getSettings(): Settings {
  const v = get<{ value: string }>(`SELECT value FROM settings WHERE key = 'tariffPerKg'`);
  return { tariffPerKg: Number(v?.value ?? 250), maxPhotoMb: Math.round(config.maxPhotoBytes / 1048576) };
}

interface ChangeRow {
  id: number;
  parcel_id: number;
  track: string;
  client_code: string;
  old_status: StatusKey | null;
  new_status: StatusKey;
  comment: string | null;
  user_name: string | null;
  created_at: string;
}

overviewRouter.get('/dashboard', (_req, res) => {
  const byStatus = statusBreakdown();
  const sum = (keys: StatusKey[]) => byStatus.filter((s) => keys.includes(s.status)).reduce((a, s) => a + s.count, 0);
  const totals = get<{ n: number; cost: number; weight: number }>(
    'SELECT COUNT(*) AS n, COALESCE(SUM(cost),0) AS cost, COALESCE(SUM(weight),0) AS weight FROM parcels',
  )!;
  const clients = get<{ n: number }>('SELECT COUNT(*) AS n FROM clients')!.n;
  const recent = all<ParcelRow>(`${PARCEL_SELECT} ORDER BY p.created_at DESC, p.id DESC LIMIT 6`);
  const changes = all<ChangeRow>(
    `SELECT h.id, h.parcel_id, p.track, c.code AS client_code, h.old_status, h.new_status, h.comment,
            u.name AS user_name, h.created_at
     FROM status_history h
     JOIN parcels p ON p.id = h.parcel_id
     JOIN clients c ON c.id = p.client_id
     LEFT JOIN users u ON u.id = h.user_id
     ORDER BY h.created_at DESC, h.id DESC LIMIT 8`,
  );
  const body: DashboardData = {
    totals: {
      all: totals.n,
      inTransit: sum(STATUS_GROUPS.inTransit),
      arrived: sum(STATUS_GROUPS.arrived),
      ready: sum(STATUS_GROUPS.ready),
      delivered: sum(STATUS_GROUPS.delivered),
      costTotal: round2(totals.cost),
      weightTotal: round2(totals.weight),
      clients,
    },
    byStatus,
    recentParcels: recent.map(toStaffParcel),
    recentChanges: changes.map(
      (r): StatusChangeItem => ({
        id: r.id,
        parcelId: r.parcel_id,
        track: r.track,
        clientCode: r.client_code,
        oldStatus: r.old_status,
        newStatus: r.new_status,
        comment: r.comment,
        userName: r.user_name,
        createdAt: r.created_at,
      }),
    ),
  };
  res.json(body);
});

overviewRouter.get('/analytics', (req, res) => {
  const period = z.enum(['7', '30', '90', 'all']).optional().default('30').parse(req.query.period);
  const days = period === 'all' ? null : Number(period);
  let from: string | null = null;
  if (days) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (days - 1));
    from = d.toISOString();
  }
  const where = from ? 'WHERE created_at >= ?' : '';
  const params = from ? [from] : [];
  const t = get<{ n: number; cost: number; weight: number; clients: number }>(
    `SELECT COUNT(*) AS n, COALESCE(SUM(cost),0) AS cost, COALESCE(SUM(weight),0) AS weight,
            COUNT(DISTINCT client_id) AS clients FROM parcels ${where}`,
    ...params,
  )!;
  // Группировка по местной дате (часовой пояс сервера).
  const parcels = all<{ created_at: string; cost: number }>(`SELECT created_at, cost FROM parcels ${where}`, ...params);
  const dayKey = (iso: string) => {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const byDayMap = new Map<string, { count: number; cost: number }>();
  for (const p of parcels) {
    const k = dayKey(p.created_at);
    const e = byDayMap.get(k) ?? { count: 0, cost: 0 };
    e.count++;
    e.cost += p.cost;
    byDayMap.set(k, e);
  }
  const start = from
    ? new Date(from)
    : parcels.length
      ? new Date(parcels.reduce((m, p) => (p.created_at < m ? p.created_at : m), parcels[0].created_at))
      : new Date();
  start.setHours(0, 0, 0, 0);
  const byDay: AnalyticsData['byDay'] = [];
  const end = new Date();
  for (const d = new Date(start); d <= end && byDay.length < 400; d.setDate(d.getDate() + 1)) {
    const k = dayKey(d.toISOString());
    const e = byDayMap.get(k);
    byDay.push({ date: k, count: e?.count ?? 0, cost: round2(e?.cost ?? 0) });
  }
  const top = all<{ code: string; name: string; count: number; cost: number }>(
    `SELECT c.code, c.name, COUNT(p.id) AS count, COALESCE(SUM(p.cost),0) AS cost
     FROM parcels p JOIN clients c ON c.id = p.client_id ${from ? 'WHERE p.created_at >= ?' : ''}
     GROUP BY c.id ORDER BY cost DESC LIMIT 5`,
    ...params,
  );
  const body: AnalyticsData = {
    period: { days, from },
    totals: {
      count: t.n,
      weight: round2(t.weight),
      cost: round2(t.cost),
      avgCost: t.n ? round2(t.cost / t.n) : 0,
      clients: t.clients,
    },
    byStatus: statusBreakdown(where, ...params),
    byDay,
    topClients: top.map((r) => ({ ...r, cost: round2(r.cost) })),
  };
  res.json(body);
});

overviewRouter.get('/activity', (req, res) => {
  const type = z.enum(['all', 'parcel', 'status', 'client', 'settings']).optional().default('all').parse(req.query.type);
  const filter: Record<typeof type, string> = {
    all: '',
    parcel: `WHERE action IN ('parcel.create','parcel.update','parcel.delete')`,
    status: `WHERE action IN ('parcel.status','parcel.deliver')`,
    client: `WHERE action LIKE 'client.%'`,
    settings: `WHERE action IN ('settings.update','auth.login')`,
  };
  const rows = all<{
    id: number;
    action: string;
    entity: string | null;
    entity_id: number | null;
    summary: string;
    user_name: string | null;
    created_at: string;
  }>(
    `SELECT id, action, entity, entity_id, summary, user_name, created_at FROM activity_log ${filter[type]}
     ORDER BY created_at DESC, id DESC LIMIT 200`,
  );
  const items: ActivityItem[] = rows.map((r) => ({
    id: r.id,
    action: r.action,
    entity: r.entity,
    entityId: r.entity_id,
    summary: r.summary,
    userName: r.user_name,
    createdAt: r.created_at,
  }));
  res.json(items);
});

overviewRouter.get('/notifications', (req, res) => {
  const unreadOnly = req.query.unread === '1';
  const rows = all<{
    id: number;
    parcel_id: number | null;
    track: string | null;
    title: string;
    body: string;
    read_at: string | null;
    created_at: string;
    client_code: string;
    client_name: string;
  }>(
    `SELECT n.id, n.parcel_id, p.track, n.title, n.body, n.read_at, n.created_at, c.code AS client_code, c.name AS client_name
     FROM notifications n JOIN clients c ON c.id = n.client_id LEFT JOIN parcels p ON p.id = n.parcel_id
     ${unreadOnly ? 'WHERE n.read_at IS NULL' : ''}
     ORDER BY n.created_at DESC, n.id DESC LIMIT 200`,
  );
  const items: NotificationItem[] = rows.map((r) => ({
    id: r.id,
    parcelId: r.parcel_id,
    track: r.track,
    title: r.title,
    body: r.body,
    readAt: r.read_at,
    createdAt: r.created_at,
    clientCode: r.client_code,
    clientName: r.client_name,
  }));
  const counts = get<{ total: number; unread: number }>(
    'SELECT COUNT(*) AS total, COALESCE(SUM(read_at IS NULL),0) AS unread FROM notifications',
  )!;
  res.json({ items, ...counts });
});

overviewRouter.get('/settings', (_req, res) => {
  res.json(getSettings());
});

overviewRouter.put('/settings', requireAdmin, (req, res) => {
  const input = settingsSchema.parse(req.body ?? {});
  const before = getSettings();
  run(`INSERT INTO settings(key, value) VALUES ('tariffPerKg', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value`, String(input.tariffPerKg));
  if (before.tariffPerKg !== input.tariffPerKg) {
    logActivity(
      currentUser(req),
      'settings.update',
      'settings',
      null,
      `Тариф по умолчанию: ${formatSom(before.tariffPerKg)} → ${formatSom(input.tariffPerKg)} за кг`,
    );
  }
  res.json(getSettings());
});

const csvCell = (v: unknown) => {
  let s = String(v ?? '');
  // Защита от формул при открытии в Excel.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

overviewRouter.get('/export/parcels.csv', (_req, res) => {
  const rows = all<ParcelRow>(`${PARCEL_SELECT} ORDER BY p.created_at DESC, p.id DESC`);
  const num = (v: number) => String(v).replace('.', ',');
  const lines = [
    ['Трек-код', 'Код клиента', 'Клиент', 'Вес, кг', 'Тариф, сом/кг', 'Стоимость доставки (расчёт), сом', 'Статус', 'Описание', 'Добавлена'].join(';'),
    ...rows.map((r) =>
      [
        r.track,
        r.client_code,
        r.client_name,
        num(r.weight),
        num(r.tariff),
        num(r.cost),
        statusLabel(r.status),
        r.description ?? '',
        new Date(r.created_at).toLocaleString('ru-RU'),
      ]
        .map(csvCell)
        .join(';'),
    ),
  ];
  const stamp = new Date().toISOString().slice(0, 10);
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="parcels-${stamp}.csv"`);
  res.send('\ufeff' + lines.join('\r\n'));
});
