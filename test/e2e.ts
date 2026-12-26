// Сквозная проверка обязательного сценария демонстрации (раздел 11 ТЗ) в настоящем браузере.
// Сервер запускается на временной базе, рабочая база не меняется.
// Запуск: npm run build && npm run test:e2e
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Browser, sleep } from './cdp.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.E2E_PORT) || 4310;
const BASE = `http://localhost:${PORT}`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tokmok-e2e-'));
const shots = path.join(ROOT, 'test', 'screenshots');
fs.mkdirSync(shots, { recursive: true });
const PHOTO = path.join(ROOT, 'demo-assets', 'DEMO-TRACK-001.jpg');
const NOTE = 'Внутреннее: хрупкое, не кантовать';

if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) {
  console.error('Сначала соберите интерфейс: npm run build');
  process.exit(1);
}

let server: ChildProcess | null = null;
async function startServer() {
  server = spawn(process.execPath, ['--import', 'tsx', 'server/index.ts'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(PORT), DATA_DIR: path.join(tmp, 'data'), UPLOAD_DIR: path.join(tmp, 'uploads') },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  server.stdout!.on('data', (d) => (log += d));
  server.stderr!.on('data', (d) => (log += d));
  for (let i = 0; i < 80; i++) {
    await sleep(250);
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) return;
    } catch {
      /* ещё стартует */
    }
  }
  throw new Error(`Сервер не запустился:\n${log}`);
}
async function stopServer() {
  if (!server) return;
  const p = server;
  server = null;
  await new Promise<void>((r) => {
    p.once('exit', () => r());
    p.kill();
  });
}

const results: { step: string; ok: boolean; info?: string }[] = [];
async function step(name: string, fn: () => Promise<string | void>) {
  try {
    const info = await fn();
    results.push({ step: name, ok: true, info: info || undefined });
    console.log(`  ✔ ${name}${info ? ` — ${info}` : ''}`);
  } catch (err) {
    results.push({ step: name, ok: false, info: (err as Error).message });
    console.log(`  ✖ ${name} — ${(err as Error).message}`);
    throw err;
  }
}
const assert = (cond: unknown, msg: string) => {
  if (!cond) throw new Error(msg);
};

const consoleErrors: string[] = [];
let b: Browser;
let parcelId = 0;

async function login(user: string, pass: string, expectPath: string) {
  // Сессии хранятся в базе и переживают перезапуск — сначала выходим из прежней.
  await b.navigate(`${BASE}/api/health`);
  await b.eval(`fetch('/api/auth/logout', {method: 'POST'})`);
  await b.navigate(`${BASE}/login`);
  await b.waitFor(`document.querySelector('#login')`);
  await b.type('#login', user);
  await b.type('#password', pass);
  await b.click('button[type=submit]');
  await b.waitFor(`location.pathname === '${expectPath}'`, 8000, `переход на ${expectPath}`);
}
async function logout() {
  await b.click('[data-testid=logout]');
  await b.waitFor(`location.pathname === '/login'`, 5000, 'возврат на страницу входа');
}
const text = () => b.eval<string>('document.body.innerText');
// В мобильной эмуляции окно растягивается под широкий контент, поэтому сравниваем с шириной устройства.
const MOBILE_W = 390;
const noHorizontalScroll = () => b.eval<boolean>('document.documentElement.scrollWidth <= ' + (MOBILE_W + 1));

try {
  console.log('Сквозная проверка демо-сценария');
  await step('1. Запуск приложения (чистая база, автозаполнение демо-данными)', async () => {
    await startServer();
    return BASE;
  });

  b = await Browser.launch(9351);
  b.on('Runtime.exceptionThrown', (p) => consoleErrors.push(p.exceptionDetails?.exception?.description ?? 'exception'));
  b.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') consoleErrors.push(p.args?.map((a: any) => a.value ?? a.description).join(' '));
  });
  await b.viewport(1440, 900);

  await step('Неверный пароль показывает понятное сообщение', async () => {
    await b.navigate(`${BASE}/login`);
    await b.waitFor(`document.querySelector('#login')`);
    await b.type('#login', 'admin');
    await b.type('#password', 'wrong-password');
    await b.click('button[type=submit]');
    await b.waitFor(`document.querySelector('[data-testid=login-error]')`);
    const msg = await b.eval<string>(`document.querySelector('[data-testid=login-error]').textContent`);
    assert(msg.includes('Неверный логин или пароль'), msg);
    await b.screenshot(path.join(shots, '00-login-error.png'));
    return msg;
  });

  await step('2. Вход сотрудника (admin)', async () => {
    await login('admin', 'admin123', '/app');
  });

  await step('3. Главная панель со статистикой', async () => {
    await b.waitFor(`document.querySelector('[data-testid=kpis]')`);
    const kpi = await b.eval<string>(`document.querySelector('[data-testid=kpis]').innerText`);
    assert(kpi.toLowerCase().includes('всего посылок') && kpi.includes('14'), `нет показателей: ${kpi}`);
    await sleep(300);
    await b.screenshot(path.join(shots, '01-dashboard.png'), 'png', 85, true);
    return kpi.replace(/\s+/g, ' ').slice(0, 120);
  });

  await step('4. Список посылок', async () => {
    await b.click('header nav a[href="/app/parcels"]');
    await b.waitFor(`location.pathname === '/app/parcels' && document.querySelectorAll('tr[data-track]').length > 0`);
    const n = await b.eval<number>(`document.querySelectorAll('tr[data-track]').length`);
    assert(n === 14, `строк ${n}`);
    await b.screenshot(path.join(shots, '02-parcels.png'), 'png', 85, true);
    return `${n} строк`;
  });

  await step('Поиск и фильтр по статусу', async () => {
    await b.type('[data-testid=parcel-search]', 'KG1002');
    await b.waitFor(`document.querySelectorAll('tr[data-track]').length === 3`, 5000, 'поиск по коду клиента');
    await b.type('[data-testid=parcel-search]', 'nothing-like-this');
    await b.waitFor(`document.body.innerText.includes('Ничего не найдено')`, 5000, 'пустой результат');
    await b.click('text=Сбросить фильтры');
    await b.waitFor(`document.querySelectorAll('tr[data-track]').length === 14`);
    await b.select('select[data-testid=status-filter]', 'in_transit');
    await b.waitFor(`document.querySelectorAll('tr[data-track]').length === 3`, 5000, 'фильтр «В пути»');
    await b.select('select[data-testid=status-filter]', '');
    await b.waitFor(`document.querySelectorAll('tr[data-track]').length === 14`);
  });

  await step('5–6. Новая посылка DEMO-TRACK-001: KG1001, 3,5 кг × 250 сом, фото → 875 сом', async () => {
    await b.click('[data-testid=new-parcel]');
    await b.waitFor(`document.querySelector('#track')`);
    const tariff = await b.eval<string>(`document.querySelector('#tariff').value`);
    assert(tariff === '250', `тариф по умолчанию ${tariff}`);
    await b.type('#track', 'DEMO-TRACK-001');
    await b.type('#clientCode', 'KG1001');
    await b.type('#weight', '3,5');
    await b.type('#description', 'Демо: кроссовки');
    await b.type('#internalNote', NOTE);
    const doc = await b.send('DOM.getDocument');
    const { nodeId } = await b.send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '[data-testid=photo-input]' });
    await b.send('DOM.setFileInputFiles', { nodeId, files: [PHOTO] });
    await b.waitFor(`document.querySelector('[data-testid=photo-preview]')`, 5000, 'превью фото');
    await b.waitFor(`document.querySelector('[data-testid=client-match]')`, 3000, 'имя клиента под кодом');
    const cost = await b.eval<string>(`document.querySelector('[data-testid=cost-preview]').textContent`);
    assert(cost.replace(/\s/g, ' ') === '875 сом', `стоимость «${cost}»`);
    await b.screenshot(path.join(shots, '03-new-parcel.png'), 'png', 85, true);
    return `стоимость ${cost}`;
  });

  await step('7. Сохранение посылки', async () => {
    await b.click('[data-testid=save-parcel]');
    await b.waitFor(`/^\\/app\\/parcels\\/\\d+$/.test(location.pathname) && document.querySelector('[data-testid=parcel-track]')`, 8000, 'карточка посылки');
    parcelId = Number(await b.eval<string>(`location.pathname.split('/').pop()`));
    const track = await b.eval<string>(`document.querySelector('[data-testid=parcel-track]').textContent`);
    const cost = await b.eval<string>(`document.querySelector('[data-testid=parcel-cost]').textContent`);
    assert(track === 'DEMO-TRACK-001', track);
    assert(cost.replace(/\s/g, ' ') === '875 сом', cost);
    await b.waitFor(`[...document.images].some(i => i.src.includes('/photo') && i.complete && i.naturalWidth > 0)`, 5000, 'фото в карточке');
    return `id ${parcelId}, ${cost}`;
  });

  await step('8–9. Статус «Готова к выдаче» и запись в истории с датой и сотрудником', async () => {
    await b.click('[data-testid=change-status]');
    await b.waitFor(`document.querySelector('[role=dialog] input[value=ready]')`);
    await b.click('[role=dialog] input[value=ready]');
    await b.type('#status-comment', 'Можно забрать после 14:00');
    await b.click('[data-testid=status-submit]');
    await b.waitFor(`!document.querySelector('[role=dialog]') && document.querySelector('[data-testid=history]').innerText.includes('Готова к выдаче')`, 6000, 'запись в истории');
    const hist = await b.eval<string>(`document.querySelector('[data-testid=history]').innerText`);
    const d = new Date();
    const today = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
    assert(hist.includes('Айбек Садыров'), 'нет сотрудника в истории');
    assert(hist.includes(today), `нет даты ${today} в истории`);
    await b.screenshot(path.join(shots, '04-parcel-ready.png'), 'png', 85, true);
    return hist.split('\n').slice(0, 3).join(' | ');
  });

  await step('10. Выход сотрудника', logout);

  await step('11–12. Клиент KG1001 видит свою посылку: фото, вес, стоимость, статус', async () => {
    await login('KG1001', 'client1001', '/my');
    await b.waitFor(`document.querySelector('[data-testid=my-parcels]')`);
    const list = await b.eval<string[]>(`[...document.querySelectorAll('[data-track]')].map(e => e.dataset.track)`);
    assert(list.includes('DEMO-TRACK-001'), 'нет новой посылки в кабинете');
    await b.screenshot(path.join(shots, '05-client-kg1001.png'), 'png', 85, true);
    await b.click('[data-track="DEMO-TRACK-001"]');
    await b.waitFor(`document.querySelector('[data-testid=my-parcel-track]')`);
    const weight = await b.eval<string>(`document.querySelector('[data-testid=my-weight]').textContent`);
    const cost = await b.eval<string>(`document.querySelector('[data-testid=my-cost]').textContent`);
    const page = await text();
    assert(weight.replace(/\s/g, ' ') === '3,5 кг', weight);
    assert(cost.replace(/\s/g, ' ') === '875 сом', cost);
    assert(page.includes('Готова к выдаче'), 'нет статуса');
    assert(page.includes('Можно забрать после 14:00'), 'нет комментария к статусу');
    assert(!page.includes(NOTE), 'клиент видит внутреннее примечание!');
    assert(!page.includes('Айбек Садыров'), 'клиент видит имя сотрудника!');
    await b.waitFor(`[...document.images].some(i => i.src.includes('/api/my/parcels/') && i.complete && i.naturalWidth > 0)`, 5000, 'фото у клиента');
    await b.screenshot(path.join(shots, '06-client-parcel.png'), 'png', 85, true);
    await b.viewport(MOBILE_W, 844, true);
    await sleep(300);
    assert(await noHorizontalScroll(), 'горизонтальная прокрутка на телефоне');
    await b.screenshot(path.join(shots, '07-client-parcel-mobile.png'), 'png', 85, true);
    await b.click('a[href="/my/notifications"]');
    await b.waitFor(`document.querySelector('[data-testid=my-notifications]')`);
    const notif = await text();
    assert(notif.includes('DEMO-TRACK-001'), 'нет уведомления о новой посылке');
    await b.screenshot(path.join(shots, '08-client-notifications-mobile.png'), 'png', 85, true);
    await b.viewport(1440, 900);
    return `${weight}, ${cost}`;
  });

  await step('Клиент не попадает в раздел сотрудника', async () => {
    await b.navigate(`${BASE}/app/parcels`);
    await b.waitFor(`location.pathname === '/my'`, 5000, 'редирект в кабинет');
  });

  await step('13. Клиент KG1002 не видит посылку KG1001', async () => {
    await b.waitFor(`document.querySelector('[data-testid=logout]')`);
    await logout();
    await login('KG1002', 'client1002', '/my');
    await b.waitFor(`document.querySelector('[data-testid=my-parcels]') || document.body.innerText.includes('нет')`);
    await b.click('text=Все');
    await sleep(200);
    const list = await b.eval<string[]>(`[...document.querySelectorAll('[data-track]')].map(e => e.dataset.track)`);
    assert(list.length > 0 && !list.includes('DEMO-TRACK-001'), `список KG1002: ${list.join(', ')}`);
    await b.navigate(`${BASE}/my/parcels/${parcelId}`);
    await b.waitFor(`document.body.innerText.includes('Посылка не найдена')`, 5000, 'отказ по прямой ссылке');
    const api = await b.eval<number>(`fetch('/api/my/parcels/${parcelId}').then(r => r.status)`);
    assert(api === 404, `API вернул ${api}`);
    await b.screenshot(path.join(shots, '09-kg1002-denied.png'));
    return `видит: ${list.join(', ')}; по ссылке — 404`;
  });

  await step('14. Перезапуск приложения — данные и фото сохранились', async () => {
    await stopServer();
    await startServer();
    await login('admin', 'admin123', '/app');
    await b.navigate(`${BASE}/app/parcels/${parcelId}`);
    await b.waitFor(`document.querySelector('[data-testid=parcel-track]')`);
    const page = await text();
    assert(page.includes('DEMO-TRACK-001') && page.includes('Готова к выдаче'), 'посылка или статус потерялись');
    await b.waitFor(`[...document.images].some(i => i.src.includes('/photo') && i.complete && i.naturalWidth > 0)`, 5000, 'фото после перезапуска');
  });

  await step('Адаптивность: панель сотрудника на узком экране', async () => {
    await b.viewport(MOBILE_W, 844, true);
    await b.navigate(`${BASE}/app/parcels`);
    await b.waitFor(`document.querySelectorAll('li[data-track]').length > 0`);
    assert(await noHorizontalScroll(), 'горизонтальная прокрутка в списке посылок');
    await b.screenshot(path.join(shots, '10-staff-parcels-mobile.png'), 'png', 85, true);
    await b.navigate(`${BASE}/app`);
    await b.waitFor(`document.querySelector('[data-testid=kpis]')`);
    assert(await noHorizontalScroll(), 'горизонтальная прокрутка на сводке');
    await b.screenshot(path.join(shots, '11-staff-dashboard-mobile.png'), 'png', 85, true);
    const more: [string, string, string][] = [
      [`/app/parcels/${parcelId}`, 'История статусов', 'parcel'],
      ['/app/parcels/new', 'Данные посылки', 'new-parcel'],
      ['/app/clients', 'KG1001', 'clients'],
      ['/app/activity', 'DEMO-TRACK-001', 'activity'],
      ['/app/analytics', 'Посылки по дням', 'analytics'],
    ];
    const wide: string[] = [];
    for (const [url, mark, name] of more) {
      await b.navigate(BASE + url);
      await b.waitFor(`document.body.innerText.toLowerCase().includes(${JSON.stringify(mark.toLowerCase())})`, 6000, `${url}: «${mark}»`);
      await sleep(300);
      if (!(await noHorizontalScroll())) wide.push(url);
      await b.screenshot(path.join(shots, `11-mobile-${name}.png`), 'png', 85, true);
    }
    assert(wide.length === 0, `горизонтальная прокрутка: ${wide.join(', ')}`);
    await b.viewport(1440, 900);
  });

  await step('Страница входа и кабинет клиента на узком экране', async () => {
    await b.viewport(MOBILE_W, 844, true);
    await login('KG1001', 'client1001', '/my');
    await b.waitFor(`document.querySelector('[data-testid=my-parcels]')`);
    assert(await noHorizontalScroll(), 'горизонтальная прокрутка в кабинете');
    await b.screenshot(path.join(shots, '13-client-list-mobile.png'), 'png', 85, true);
    await b.eval(`fetch('/api/auth/logout', {method: 'POST'})`);
    await b.navigate(`${BASE}/login`);
    await b.waitFor(`document.querySelector('#login')`);
    assert(await noHorizontalScroll(), 'горизонтальная прокрутка на странице входа');
    await b.screenshot(path.join(shots, '14-login-mobile.png'), 'png', 85, true);
    await b.viewport(1440, 900);
    await login('admin', 'admin123', '/app');
  });

  await step('Остальные разделы открываются без ошибок', async () => {
    const pages: [string, string][] = [
      ['/app/clients', 'KG1001'],
      ['/app/notifications', 'DEMO-TRACK-001'],
      ['/app/activity', 'DEMO-TRACK-001'],
      ['/app/analytics', 'Посылки по дням'],
      ['/app/settings', 'Тариф по умолчанию'],
    ];
    for (const [url, mark] of pages) {
      await b.navigate(BASE + url);
      await b.waitFor(`document.body.innerText.toLowerCase().includes(${JSON.stringify(mark.toLowerCase())})`, 6000, `${url}: «${mark}»`);
      await sleep(400);
      await b.screenshot(path.join(shots, `12${url.replace(/\//g, '-')}.png`), 'png', 85, true);
    }
  });

  await step('Ошибок в консоли браузера нет', async () => {
    // 401 на /api/auth/me до входа — ожидаемое поведение, его браузер пишет как сетевую ошибку
    const real = consoleErrors.filter((e) => !/401|Unauthorized/.test(e));
    assert(real.length === 0, real.join('\n'));
  });
} catch {
  process.exitCode = 1;
} finally {
  await b!?.close();
  await stopServer();
  try {
    fs.rmSync(tmp, { recursive: true, force: true });
  } catch {
    /* ignore */
  }
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\nИтого: ${results.length - failed} из ${results.length} шагов прошли. Скриншоты: ${path.relative(ROOT, shots)}`);
}
