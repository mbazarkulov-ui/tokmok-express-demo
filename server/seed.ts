// Заполнение базы демо-данными. Повторный запуск ничего не дублирует:
// существующие клиенты, логины и посылки (по коду, логину и трек-коду) пропускаются.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.ts';
import { db, get, migrate, run, tx } from './db.ts';
import { hashPassword } from './auth.ts';
import { logActivity, notifyClient } from './services/log.ts';
import { DEMO_CLIENTS, DEMO_PARCELS, DEMO_STAFF } from './seed-data.ts';
import { calcCost, formatKg, formatSom } from '../shared/money.ts';
import { STATUSES, statusDef, statusIndex, statusLabel, statusPhrase, type StatusKey } from '../shared/statuses.ts';

const HOUR = 3600_000;
const DAY = 24 * HOUR;

// Типичная длительность этапов, часов: Китай → отправка → в пути → прибытие → склад → готова → выдана.
const STEP_HOURS = [30, 20, 140, 5, 16, 36];

const COMMENTS: Partial<Record<StatusKey, (d: Date) => string>> = {
  cn_sent: (d) => `Партия GZ-${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`,
  ready: () => 'Можно забрать в рабочее время',
  delivered: () => 'Выдана лично клиенту',
};

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface SeedResult {
  users: number;
  clients: number;
  parcels: number;
}

export async function seed(): Promise<SeedResult> {
  migrate();
  const now = Date.now();
  const result: SeedResult = { users: 0, clients: 0, parcels: 0 };

  // Хэши паролей считаем до транзакции (bcrypt медленный).
  const staffHashes = DEMO_STAFF.map((s) => hashPassword(s.password));
  const clientHashes = DEMO_CLIENTS.map((c) => (c.password ? hashPassword(c.password) : null));

  tx(() => {
    DEMO_STAFF.forEach((s, i) => {
      const r = run(
        `INSERT OR IGNORE INTO users(login, password_hash, role, name) VALUES (?, ?, ?, ?)`,
        s.login,
        staffHashes[i],
        s.role,
        s.name,
      );
      result.users += Number(r.changes);
    });

    DEMO_CLIENTS.forEach((c, i) => {
      const created = new Date(now - c.daysAgo * DAY).toISOString();
      const r = run(
        `INSERT OR IGNORE INTO clients(code, name, phone, created_at) VALUES (?, ?, ?, ?)`,
        c.code,
        c.name,
        c.phone,
        created,
      );
      result.clients += Number(r.changes);
      const hash = clientHashes[i];
      if (hash) {
        const clientId = get<{ id: number }>('SELECT id FROM clients WHERE code = ?', c.code)!.id;
        const u = run(
          `INSERT OR IGNORE INTO users(login, password_hash, role, name, client_id, created_at) VALUES (?, ?, 'client', ?, ?, ?)`,
          c.code,
          hash,
          c.name,
          clientId,
          created,
        );
        result.users += Number(u.changes);
      }
    });

    const admin = get<{ id: number; name: string }>(`SELECT id, name FROM users WHERE login = 'admin'`);
    const operator = get<{ id: number; name: string }>(`SELECT id, name FROM users WHERE login = 'operator'`) ?? admin;
    if (!admin || !operator) throw new Error('Нет демо-сотрудников');

    DEMO_PARCELS.forEach((p, idx) => {
      if (get('SELECT 1 FROM parcels WHERE track = ?', p.track)) return;
      const client = get<{ id: number }>('SELECT id FROM clients WHERE code = ?', p.client);
      if (!client) return;
      const rnd = rng(idx * 131 + 7);

      // Время приёмки: N дней назад, в рабочие часы склада.
      const day0 = new Date(now - p.daysAgo * DAY);
      day0.setHours(9 + Math.floor(rnd() * 8), Math.floor(rnd() * 60), 0, 0);
      let start = day0.getTime();
      if (start > now - HOUR) start = now - HOUR - Math.floor(rnd() * 2 * HOUR);

      const target = statusIndex(p.status);
      const steps = STEP_HOURS.slice(0, target).map((h) => h * (0.7 + rnd() * 0.6) * HOUR);
      const total = steps.reduce((a, b) => a + b, 0);
      const available = Math.max(now - start - 30 * 60_000, 60_000);
      const k = total > available ? available / total : 1;
      const times = [start];
      for (const s of steps) times.push(times[times.length - 1] + s * k);

      const createdIso = new Date(start).toISOString();
      const cost = calcCost(p.weight, p.tariff);
      let photo: string | null = null;
      const src = path.join(config.seedAssetsDir, 'photos', `${p.track}.jpg`);
      if (p.photo && fs.existsSync(src)) {
        photo = `${crypto.randomUUID()}.jpg`;
        fs.copyFileSync(src, path.join(config.uploadDir, photo));
      }

      const ins = run(
        `INSERT INTO parcels(track, client_id, weight, tariff, cost, status, description, internal_note, photo, created_by, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        p.track,
        client.id,
        p.weight,
        p.tariff,
        cost,
        p.status,
        p.description,
        p.note ?? null,
        photo,
        operator.id,
        createdIso,
        new Date(times[times.length - 1]).toISOString(),
      );
      const parcelId = Number(ins.lastInsertRowid);
      result.parcels++;

      logActivity(
        operator,
        'parcel.create',
        'parcel',
        parcelId,
        `Добавлена посылка ${p.track} для ${p.client}: ${formatKg(p.weight)} × ${formatSom(p.tariff)} = ${formatSom(cost)}`,
        createdIso,
      );

      for (let s = 0; s <= target; s++) {
        const status = STATUSES[s].key;
        const at = new Date(times[s]);
        const atIso = at.toISOString();
        // Этапы в Китае отмечает оператор по данным китайского склада, в Кыргызстане — администратор.
        const actor = s <= 2 ? operator : admin;
        const comment = s === 0 ? 'Посылка добавлена в систему' : (COMMENTS[status]?.(at) ?? null);
        run(
          `INSERT INTO status_history(parcel_id, old_status, new_status, comment, user_id, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
          parcelId,
          s === 0 ? null : STATUSES[s - 1].key,
          status,
          comment,
          actor.id,
          atIso,
        );
        const def = statusDef(status)!;
        const isLast = s === target;
        const unread = isLast && now - times[s] < 3 * DAY;
        const readAt = unread ? null : new Date(Math.min(times[s] + 2 * HOUR, now)).toISOString();
        const title = s === 0 ? `Новая посылка ${p.track}` : `Посылка ${p.track}: ${statusPhrase(status)}`;
        const body = [def.notify, s === 0 ? null : comment].filter(Boolean).join(' ');
        notifyClient(client.id, parcelId, title, body, atIso, readAt);
        if (s > 0) {
          logActivity(
            actor,
            status === 'delivered' ? 'parcel.deliver' : 'parcel.status',
            'parcel',
            parcelId,
            status === 'delivered'
              ? `Посылка ${p.track} выдана клиенту ${p.client}`
              : `Статус ${p.track}: «${statusLabel(STATUSES[s - 1].key)}» → «${statusLabel(status)}»`,
            atIso,
          );
        }
      }
    });
  });
  return result;
}

/** Полная очистка: удаляет все записи и загруженные фото, затем заново заполняет демо-данными. */
export async function resetDatabase(): Promise<SeedResult> {
  migrate();
  tx(() => {
    for (const t of ['sessions', 'notifications', 'status_history', 'activity_log', 'parcels', 'users', 'clients', 'settings']) {
      db.exec(`DELETE FROM ${t}`);
    }
  });
  let locked = 0;
  for (const f of fs.readdirSync(config.uploadDir)) {
    if (f === '.gitkeep') continue;
    try {
      fs.rmSync(path.join(config.uploadDir, f), { force: true, recursive: true });
    } catch {
      locked++; // файл занят (например, его отдаёт запущенный сервер) — в базе на него больше нет ссылок
    }
  }
  if (locked) console.warn(`Не удалось удалить ${locked} файл(ов) фото: они заняты. Остановите сервер и повторите сброс.`);
  return seed();
}
