// Проверки API: роли, изоляция данных клиентов, валидация, расчёт стоимости, фото, история.
// Запуск: npm test  (работает на временной базе, рабочую базу не трогает)
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tokmok-api-test-'));
process.env.DATA_DIR = path.join(tmp, 'data');
process.env.UPLOAD_DIR = path.join(tmp, 'uploads');

const { db, migrate } = await import('../server/db.ts');
const { seed } = await import('../server/seed.ts');
const { createApp } = await import('../server/app.ts');
const { ROOT, parseTrustProxy } = await import('../server/config.ts');

let server: Server;
let base = '';

class Session {
  cookie = '';
  async req(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) {
    const isForm = body instanceof FormData;
    const res = await fetch(base + url, {
      method,
      headers: {
        ...(this.cookie ? { cookie: this.cookie } : {}),
        ...(body !== undefined && !isForm ? { 'content-type': 'application/json' } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
    const set = res.headers.get('set-cookie');
    if (set) this.cookie = set.split(';')[0];
    const type = res.headers.get('content-type') ?? '';
    const data = type.includes('json') ? await res.json() : await res.arrayBuffer();
    return { status: res.status, data: data as any, type };
  }
  get = (url: string) => this.req('GET', url);
  post = (url: string, body?: unknown, headers?: Record<string, string>) => this.req('POST', url, body ?? {}, headers);
  put = (url: string, body?: unknown) => this.req('PUT', url, body ?? {});
  del = (url: string) => this.req('DELETE', url);
  async login(login: string, password: string) {
    const r = await this.post('/api/auth/login', { login, password });
    assert.equal(r.status, 200, `вход ${login}: ${JSON.stringify(r.data)}`);
    return this;
  }
}

const photoBytes = fs.readFileSync(path.join(ROOT, 'server', 'seed-assets', 'photos', 'YT2612180044571.jpg'));

function parcelForm(fields: Record<string, string>, photo?: { bytes: Buffer | string; type: string; name: string }) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  if (photo) {
    const part = typeof photo.bytes === 'string' ? photo.bytes : new Uint8Array(photo.bytes);
    fd.set('photo', new Blob([part], { type: photo.type }), photo.name);
  }
  return fd;
}

before(async () => {
  migrate();
  await seed();
  await new Promise<void>((resolve) => {
    server = createApp().listen(0, () => resolve());
  });
  const addr = server.address();
  base = `http://127.0.0.1:${typeof addr === 'object' && addr ? addr.port : 0}`;
});

after(async () => {
  await new Promise((r) => server?.close(r));
  db.close();
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
  } catch {
    /* Windows может ещё держать файл базы — временная папка удалится системой */
  }
});

describe('авторизация', () => {
  it('неверный пароль — 401 с понятным сообщением', async () => {
    const r = await new Session().post('/api/auth/login', { login: 'admin', password: 'wrong' });
    assert.equal(r.status, 401);
    assert.equal(r.data.error, 'Неверный логин или пароль');
  });

  it('без входа API недоступно', async () => {
    const s = new Session();
    assert.equal((await s.get('/api/parcels')).status, 401);
    assert.equal((await s.get('/api/my/parcels')).status, 401);
    assert.equal((await s.get('/api/dashboard')).status, 401);
  });

  it('выход завершает сессию на сервере', async () => {
    const s = await new Session().login('operator', 'operator123');
    const cookie = s.cookie;
    assert.equal((await s.get('/api/auth/me')).status, 200);
    await s.post('/api/auth/logout');
    s.cookie = cookie; // старый токен больше не работает
    assert.equal((await s.get('/api/auth/me')).status, 401);
  });

  it('запрос с чужого адреса отклоняется', async () => {
    const s = await new Session().login('admin', 'admin123');
    const r = await s.post('/api/parcels/1/status', { status: 'delivered' }, { origin: 'http://evil.example' });
    assert.equal(r.status, 403);
  });

  // Тесты обращаются к серверу с этого же компьютера, а такому прокси сервер доверяет по умолчанию.
  it('за прокси хостинга адрес сайта берётся из X-Forwarded-Host', async () => {
    const s = new Session();
    const body = { login: 'proxy-check', password: 'x' };
    const own = await s.post('/api/auth/login', body, { origin: 'https://demo.example', 'x-forwarded-host': 'demo.example' });
    assert.equal(own.status, 401, 'запрос со своего адреса доходит до проверки пароля');
    const foreign = await s.post('/api/auth/login', body, { origin: 'https://evil.example', 'x-forwarded-host': 'demo.example' });
    assert.equal(foreign.status, 403);
  });

  it('лимит попыток входа за прокси считается для каждого посетителя отдельно', async () => {
    const s = new Session();
    const attempt = (ip: string) => s.post('/api/auth/login', { login: 'limit-check', password: 'x' }, { 'x-forwarded-for': ip });
    for (let i = 0; i < 10; i++) assert.equal((await attempt('203.0.113.1')).status, 401);
    assert.equal((await attempt('203.0.113.1')).status, 429);
    assert.equal((await attempt('203.0.113.2')).status, 401, 'другой посетитель не заблокирован');
  });

  it('TRUST_PROXY: по умолчанию сервер верит только своему компьютеру', () => {
    assert.equal(parseTrustProxy(undefined), 'loopback');
    assert.equal(parseTrustProxy(''), 'loopback');
    assert.equal(parseTrustProxy('true'), true);
    assert.equal(parseTrustProxy('false'), false);
    assert.equal(parseTrustProxy('1'), 1);
    assert.equal(parseTrustProxy('10.0.0.0/8'), '10.0.0.0/8');
  });
});

describe('сценарий демонстрации', () => {
  let parcelId = 0;
  const staff = new Session();
  const kg1001 = new Session();
  const kg1002 = new Session();

  before(async () => {
    await staff.login('admin', 'admin123');
    await kg1001.login('KG1001', 'client1001');
    await kg1002.login('kg1002', 'client1002'); // логин без учёта регистра
  });

  it('сотрудник создаёт посылку с фото; стоимость 3,5 × 250 = 875', async () => {
    const r = await staff.post(
      '/api/parcels',
      parcelForm(
        { track: 'demo-track-001', clientCode: 'kg1001', weight: '3,5', tariff: '250', description: 'Тестовая посылка', internalNote: 'Секрет склада' },
        { bytes: photoBytes, type: 'image/jpeg', name: 'box.jpg' },
      ),
    );
    assert.equal(r.status, 201, JSON.stringify(r.data));
    assert.equal(r.data.track, 'DEMO-TRACK-001');
    assert.equal(r.data.clientCode, 'KG1001');
    assert.equal(r.data.weight, 3.5);
    assert.equal(r.data.cost, 875);
    assert.equal(r.data.status, 'cn_received');
    assert.ok(r.data.photoUrl);
    assert.equal(r.data.history.length, 1);
    parcelId = r.data.id;
    const photo = await staff.get(r.data.photoUrl);
    assert.equal(photo.status, 200);
    assert.ok(photo.type.startsWith('image/jpeg'));
  });

  it('смена статуса пишет историю с сотрудником и уведомление клиенту', async () => {
    const r = await staff.post(`/api/parcels/${parcelId}/status`, { status: 'ready', comment: 'Можно забирать' });
    assert.equal(r.status, 200);
    assert.equal(r.data.status, 'ready');
    const h = r.data.history[0];
    assert.equal(h.oldStatus, 'cn_received');
    assert.equal(h.newStatus, 'ready');
    assert.equal(h.userName, 'Айбек Садыров');
    assert.ok(Date.parse(h.createdAt) > Date.now() - 60_000);
    const n = await kg1001.get('/api/my/notifications');
    assert.ok(n.data.items.some((x: any) => x.parcelId === parcelId && x.title.includes('готова к выдаче')));
    const same = await staff.post(`/api/parcels/${parcelId}/status`, { status: 'ready' });
    assert.equal(same.status, 400);
  });

  it('клиент KG1001 видит свою посылку без внутренних данных', async () => {
    const list = await kg1001.get('/api/my/parcels');
    const p = list.data.find((x: any) => x.track === 'DEMO-TRACK-001');
    assert.ok(p, 'посылка есть в списке');
    assert.equal(p.cost, 875);
    assert.equal(p.status, 'ready');
    assert.equal('internalNote' in p, false);
    assert.equal('clientName' in p, false);
    const d = await kg1001.get(`/api/my/parcels/${parcelId}`);
    assert.equal(d.status, 200);
    assert.equal('internalNote' in d.data, false);
    assert.ok(d.data.history.every((h: any) => !('userName' in h)), 'без имён сотрудников');
    assert.ok(!JSON.stringify(d.data).includes('Секрет склада'));
    const photo = await kg1001.get(d.data.photoUrl);
    assert.equal(photo.status, 200);
  });

  it('клиент KG1002 не видит посылку KG1001 ни в списке, ни по подмене ID', async () => {
    const list = await kg1002.get('/api/my/parcels');
    assert.ok(list.data.length > 0);
    assert.ok(!list.data.some((x: any) => x.track === 'DEMO-TRACK-001'));
    assert.equal((await kg1002.get(`/api/my/parcels/${parcelId}`)).status, 404);
    assert.equal((await kg1002.get(`/api/my/parcels/${parcelId}/photo`)).status, 404);
    const n = await kg1002.get('/api/my/notifications');
    assert.ok(!n.data.items.some((x: any) => x.parcelId === parcelId));
    assert.equal((await kg1002.post('/api/my/notifications/1/read')).status, 404, 'чужое уведомление');
  });

  it('клиент не получает доступ к разделам сотрудника', async () => {
    assert.equal((await kg1002.get('/api/parcels')).status, 403);
    assert.equal((await kg1002.get(`/api/parcels/${parcelId}`)).status, 403);
    assert.equal((await kg1002.get(`/api/parcels/${parcelId}/photo`)).status, 403);
    assert.equal((await kg1002.get('/api/clients')).status, 403);
    assert.equal((await kg1002.get('/api/dashboard')).status, 403);
    assert.equal((await kg1002.post(`/api/parcels/${parcelId}/status`, { status: 'delivered' })).status, 403);
    // Роль из тела запроса игнорируется
    assert.equal((await kg1002.post('/api/auth/login', { login: 'KG1002', password: 'client1002', role: 'admin' })).data.role, 'client');
  });

  it('сводка считает показатели из базы', async () => {
    const d = await staff.get('/api/dashboard');
    assert.equal(d.status, 200);
    assert.equal(d.data.totals.all, 15);
    assert.equal(d.data.totals.ready, 3);
    const sum = d.data.byStatus.reduce((a: number, s: any) => a + s.count, 0);
    assert.equal(sum, 15);
    assert.equal(d.data.recentParcels[0].track, 'DEMO-TRACK-001');
  });

  it('поиск и фильтр по статусу', async () => {
    const q = await staff.get('/api/parcels?q=demo-track');
    assert.equal(q.data.total, 1);
    const byCode = await staff.get('/api/parcels?q=KG1002');
    assert.equal(byCode.data.total, 3);
    const ready = await staff.get('/api/parcels?status=ready');
    assert.ok(ready.data.items.every((p: any) => p.status === 'ready'));
    const old = await staff.get('/api/parcels?sort=old&pageSize=200');
    const dates = old.data.items.map((p: any) => p.createdAt);
    assert.deepEqual(dates, [...dates].sort());
  });

  it('изменение посылки пересчитывает стоимость и пишется в журнал', async () => {
    const r = await staff.put(
      `/api/parcels/${parcelId}`,
      parcelForm({ track: 'DEMO-TRACK-001', clientCode: 'KG1001', weight: '4', tariff: '250', description: 'Тестовая посылка', internalNote: 'Секрет склада' }),
    );
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.cost, 1000);
    assert.ok(r.data.photoUrl, 'фото сохранилось');
    const log = await staff.get('/api/activity?type=parcel');
    assert.ok(log.data.some((a: any) => a.action === 'parcel.update' && a.summary.includes('вес')));
  });

  it('сотрудник без прав администратора не может удалить посылку', async () => {
    const op = await new Session().login('operator', 'operator123');
    assert.equal((await op.del(`/api/parcels/${parcelId}`)).status, 403);
  });
});

describe('проверка данных', () => {
  const staff = new Session();
  before(async () => {
    await staff.login('operator', 'operator123');
  });
  const base = { track: 'VALID-001', clientCode: 'KG1003', weight: '1', tariff: '250' };

  it('вес должен быть больше нуля', async () => {
    const r = await staff.post('/api/parcels', parcelForm({ ...base, weight: '0' }));
    assert.equal(r.status, 400);
    assert.equal(r.data.fields.weight, 'Вес должен быть больше нуля');
  });
  it('тариф не может быть отрицательным', async () => {
    const r = await staff.post('/api/parcels', parcelForm({ ...base, tariff: '-5' }));
    assert.equal(r.status, 400);
    assert.equal(r.data.fields.tariff, 'Тариф не может быть отрицательным');
  });
  it('трек-код и код клиента обязательны', async () => {
    const r = await staff.post('/api/parcels', parcelForm({ ...base, track: '', clientCode: '' }));
    assert.equal(r.status, 400);
    assert.ok(r.data.fields.track);
    assert.ok(r.data.fields.clientCode);
  });
  it('неизвестный клиент', async () => {
    const r = await staff.post('/api/parcels', parcelForm({ ...base, clientCode: 'KG9999' }));
    assert.equal(r.status, 400);
    assert.match(r.data.fields.clientCode, /не найден/);
  });
  it('дубликат трек-кода', async () => {
    const r = await staff.post('/api/parcels', parcelForm({ ...base, track: 'YT2612180044571' }));
    assert.equal(r.status, 409);
  });
  it('не картинка под видом PNG отклоняется', async () => {
    const r = await staff.post('/api/parcels', parcelForm(base, { bytes: 'not an image', type: 'image/png', name: 'x.png' }));
    assert.equal(r.status, 400);
    assert.ok(r.data.fields.photo);
    assert.equal((await staff.get('/api/parcels?q=VALID-001')).data.total, 0, 'посылка не создана');
  });
  it('недопустимый тип файла', async () => {
    const r = await staff.post('/api/parcels', parcelForm(base, { bytes: 'GIF89a', type: 'image/gif', name: 'x.gif' }));
    assert.equal(r.status, 400);
  });
});

describe('клиенты, настройки, экспорт', () => {
  const admin = new Session();
  const operator = new Session();
  before(async () => {
    await admin.login('admin', 'admin123');
    await operator.login('operator', 'operator123');
  });

  it('сотрудник добавляет клиента с доступом в кабинет, клиент входит и видит пустой список', async () => {
    const r = await operator.post('/api/clients', { code: 'kg1007', name: 'Тестовый Клиент', phone: '+996 700 000 107', password: 'secret77' });
    assert.equal(r.status, 201, JSON.stringify(r.data));
    const dup = await operator.post('/api/clients', { code: 'KG1007', name: 'Повтор', phone: '', password: '' });
    assert.equal(dup.status, 409);
    const c = await new Session().login('KG1007', 'secret77');
    const list = await c.get('/api/my/parcels');
    assert.deepEqual(list.data, []);
    const card = await operator.get(`/api/clients/${r.data.id}`);
    assert.equal(card.data.login, 'KG1007');
    assert.equal(card.data.parcelCount, 0);
  });

  it('короткий пароль и пустое имя не принимаются', async () => {
    const r = await operator.post('/api/clients', { code: 'KG1008', name: '', phone: '', password: '123' });
    assert.equal(r.status, 400);
    assert.ok(r.data.fields.name);
    assert.ok(r.data.fields.password);
  });

  it('тариф по умолчанию меняет только администратор', async () => {
    assert.equal((await operator.put('/api/settings', { tariffPerKg: '300' })).status, 403);
    const r = await admin.put('/api/settings', { tariffPerKg: '262,5' });
    assert.equal(r.status, 200);
    assert.equal(r.data.tariffPerKg, 262.5);
    assert.equal((await operator.get('/api/settings')).data.tariffPerKg, 262.5);
    assert.equal((await admin.put('/api/settings', { tariffPerKg: '-1' })).status, 400);
    await admin.put('/api/settings', { tariffPerKg: '250' });
  });

  it('экспорт посылок в CSV', async () => {
    const r = await operator.get('/api/export/parcels.csv');
    assert.equal(r.status, 200);
    assert.ok(r.type.startsWith('text/csv'));
    const csv = new TextDecoder().decode(r.data as ArrayBuffer);
    assert.ok(csv.includes('Трек-код;Код клиента'));
    assert.ok(csv.includes('YT2612180044571'));
  });

  it('аналитика за период', async () => {
    const r = await operator.get('/api/analytics?period=7');
    assert.equal(r.status, 200);
    const sum = r.data.byStatus.reduce((a: number, s: any) => a + s.count, 0);
    assert.equal(sum, r.data.totals.count);
    assert.equal(r.data.byDay.length, 7);
  });
});

describe('повторное заполнение демо-данными', () => {
  it('не создаёт дубликатов', async () => {
    const r = await seed();
    assert.deepEqual(r, { users: 0, clients: 0, parcels: 0 });
  });
});
