/* Данные демо, расчёты, действия с отменой, уведомления, синхронизация. */
{
const J = window.J;
const DAY = 864e5, HR = 36e5;
J.DAY = DAY;

J.ST = [
  {t: 'Принято на складе в Китае', s: 'Принято в Китае', c: 'Посылка принята на складе в Гуанчжоу'},
  {t: 'Отправлено из Китая', s: 'Отправлено', c: 'Посылка отправлена из Китая'},
  {t: 'В пути', s: 'В пути', c: 'Посылка в пути в Кыргызстан'},
  {t: 'Прибыло в Кыргызстан', s: 'Прибыло в КР', c: 'Посылка прибыла в Кыргызстан'},
  {t: 'На складе в Кыргызстане', s: 'На складе КР', c: 'Посылка на складе в Бишкеке'},
  {t: 'Готово к выдаче', s: 'Готово к выдаче', c: 'Посылка готова к выдаче'},
  {t: 'Выдано клиенту', s: 'Выдано', c: 'Посылка выдана. Спасибо, что выбрали нас!'},
];

/* ---------- форматирование ---------- */
const pad = n => String(n).padStart(2, '0');
J.sod = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
const nf2 = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const nf1 = new Intl.NumberFormat('ru-RU', {minimumFractionDigits: 0, maximumFractionDigits: 1});
const nf0 = new Intl.NumberFormat('ru-RU', {maximumFractionDigits: 0});
J.kg = x => nf1.format(Math.round((+x || 0) * 10) / 10);
J.kg2 = x => nf2.format(+x || 0);
J.money = x => '$' + nf2.format(+x || 0);
J.money0 = x => '$' + nf0.format(Math.round(+x || 0));
J.som = x => nf0.format(Math.round((+x || 0) * (J.S?.settings.rate || 87.5))) + ' сом';
J.int = x => nf0.format(x);
const MON = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
J.date = t => { const d = new Date(t); return `${d.getDate()} ${MON[d.getMonth()]}`; };
J.time = t => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
J.when = t => {
  const T = J.sod(), d = J.sod(t);
  if (d === T) return 'сегодня ' + J.time(t);
  if (d === T - DAY) return 'вчера ' + J.time(t);
  return J.date(t) + ', ' + J.time(t);
};
J.ago = t => {
  const m = Math.round((Date.now() - t) / 6e4);
  if (m < 1) return 'только что';
  if (m < 60) return m + ' мин назад';
  const h = Math.round(m / 60);
  if (h < 24) return h + ' ч назад';
  return J.when(t);
};
J.plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; };
J.days = n => n + ' ' + J.plural(n, 'день', 'дня', 'дней');
J.tail = (tr, n = 4) => String(tr).slice(-n);
J.mmdd = t => { const d = new Date(t); return pad(d.getMonth() + 1) + pad(d.getDate()); };
J.bcode = b => b ? 'GZ-' + J.mmdd(b.sent) : '—';
J.initials = n => String(n).split(/\s+/).map(w => w[0]).slice(0, 2).join('');
J.uid = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);

/* ---------- расчёт стоимости ---------- */
J.billable = (w, st = J.S.settings) => {
  w = +w || 0;
  const step = +st.step || .1;
  const k = w / step;
  let r = st.mode === 'up' ? Math.ceil(k - 1e-9) * step : Math.round(k) * step;
  r = Math.round(r * 100) / 100;
  return Math.max(+st.min || 0, r);
};
J.cost = p => Math.round(p.bill * p.tariff * 100) / 100;

/* ---------- демо-данные ---------- */
J.seed = () => {
  const r = J.rnd(20261218);
  const pick = a => a[Math.floor(r() * a.length)];
  const now = Date.now(), T = J.sod(now);
  const staff = [
    {id: 's1', name: 'Айбек Жумабеков', role: 'admin', loc: 'Бишкек'},
    {id: 's2', name: 'Нургуль Осмонова', role: 'staff', loc: 'Бишкек'},
    {id: 's3', name: 'Эрмек Садыков', role: 'staff', loc: 'Бишкек'},
    {id: 's4', name: 'Ли Вэй', role: 'staff', loc: 'Гуанчжоу'},
    {id: 's5', name: 'Чжан Мин', role: 'staff', loc: 'Гуанчжоу'},
  ];
  const CN = ['s4', 's5'], KG = ['s1', 's2', 's3'];
  const CL = [['JK-0142', 'Айгерим Токтосунова'], ['JK-0118', 'Бакыт Асанов'], ['JK-0203', 'Мээрим Абдыкадырова'], ['JK-0087', 'Тимур Ким'],
    ['JK-0256', 'Жылдыз Мамытова'], ['JK-0311', 'Азамат Исаков'], ['JK-0175', 'Гулнара Сулайманова'], ['JK-0064', 'Данияр Рыскулов'],
    ['JK-0290', 'Алина Петренко'], ['JK-0229', 'Нурлан Бекболотов'], ['JK-0333', 'Айпери Эсенова'], ['JK-0150', 'Руслан Омуралиев']];
  const clients = CL.map(([code, name], i) => ({
    code, name,
    phone: `+996 555 ${pad(11 + i * 7)} ${pad(20 + Math.floor(r() * 79))} ${pad(10 + Math.floor(r() * 89))}`,
    pin: code === 'JK-0142' ? '1234' : code === 'JK-0118' ? '4321' : String(1000 + Math.floor(r() * 9000)),
    since: T - (40 + Math.floor(r() * 500)) * DAY,
  }));
  const settings = {tariff: 3.2, rate: 87.5, min: 1, step: .1, mode: 'up', days: 14, notify: [0, 1, 3, 4, 5, 6]};
  const batches = [
    {id: 'b1', sent: T - 23 * DAY + 19 * HR, days: 14, route: 'torugart'},
    {id: 'b2', sent: T - 15 * DAY + 20 * HR, days: 14, route: 'irkeshtam'},
    {id: 'b3', sent: T - 10 * DAY + 18 * HR, days: 14, route: 'torugart'},
    {id: 'b4', sent: T - 6 * DAY + 21 * HR, days: 15, route: 'irkeshtam'},
    {id: 'b5', sent: T - 2 * DAY + 19 * HR, days: 14, route: 'torugart'},
  ];
  const DESC = ['Кроссовки, 2 пары', 'Детская одежда', 'Чехлы для телефонов, 50 шт', 'Пуховик', 'Автозапчасти', 'Кухонные принадлежности',
    'Светодиодные ленты', 'Ткань, 3 рулона', 'Игрушки', 'Косметика', 'Сумки, 5 шт', 'Наушники', 'Постельное бельё', 'Инструменты',
    'Спортивный костюм', 'Детская обувь', 'Посуда', 'Шторы', 'Товары для дома', 'Аксессуары для волос', 'Зарядные устройства', 'Платья, 4 шт',
    'Рюкзак школьный', 'Мелкая бытовая техника', 'Канцтовары'];
  const NOTES = ['Хрупкое — стекло внутри, не ставить вниз', 'Клиент просил позвонить перед выдачей', 'Две коробки скреплены вместе',
    'Упаковка надорвана при приёмке, фото есть', 'Заберёт брат клиента, паспорт на имя клиента'];
  const digits = n => Array.from({length: n}, () => Math.floor(r() * 10)).join('');
  const track = () => { const t = r(); return t < .3 ? 'YT' + digits(13) : t < .5 ? 'SF' + digits(12) : t < .65 ? 'JT' + digits(13) : t < .85 ? '78' + digits(12) : '43' + digits(11); };
  const weight = () => { const t = r(); const w = t < .6 ? .3 + r() * 3 : t < .88 ? 3 + r() * 9 : 12 + r() * 18; return Math.round(w * 100) / 100; };

  // группы: [партия, статусы, особые даты «готово»]
  const plan = [
    ['b1', [6, 6, 6, 6, 6, 6, 6, 6, 5, 5, 5, 5, 4, 4, 4]],
    ['b2', Array(9).fill(2)],
    ['b3', Array(9).fill(2)],
    ['b4', Array(8).fill(2)],
    ['b5', Array(7).fill(1)],
    [null, Array(8).fill(0)],
    ['kg', [4, 4]],
  ];
  const readyAt = {8: T - DAY + 15 * HR, 9: T - 5 * DAY + 12 * HR, 10: T - 4 * DAY + 17 * HR, 11: T - DAY + 11 * HR};
  // посылки демо-клиента JK-0142: [группа, индекс]
  const mine = {'0:0': 1, '0:1': 1, '0:8': 1, '1:0': 1, '2:0': 1, '4:0': 1, '5:0': 1};
  const others = clients.slice(1).map(c => c.code);
  const parcels = [];
  let n = 0;
  plan.forEach(([bid, sts], gi) => {
    const b = batches.find(x => x.id === bid);
    sts.forEach((st, i) => {
      n++;
      const client = mine[gi + ':' + i] ? 'JK-0142' : pick(others);
      const w = weight();
      const hist = [];
      let t;
      if (bid === 'kg') {
        t = T - DAY + (13 + i * 2) * HR;
        hist.push({st: 4, at: t, by: 's2'});
      } else {
        t = b ? b.sent - (0.8 + r() * 3.2) * DAY : T - r() * 2.6 * DAY - HR;
        hist.push({st: 0, at: t, by: pick(CN)});
        if (st >= 1) hist.push({st: 1, at: (t = b.sent), by: pick(CN)});
        if (st >= 2) hist.push({st: 2, at: (t = b.sent + (0.7 + r() * .5) * DAY), by: pick(CN)});
        const arrive = b ? b.sent + b.days * DAY - r() * .8 * DAY : 0;
        if (st >= 3) hist.push({st: 3, at: (t = arrive), by: pick(KG)});
        if (st >= 4) hist.push({st: 4, at: (t = arrive + (2 + r() * 16) * HR), by: pick(KG)});
        if (st >= 5) hist.push({st: 5, at: (t = readyAt[i] && gi === 0 ? readyAt[i] : t + (3 + r() * 20) * HR), by: pick(KG)});
        if (st >= 6) hist.push({st: 6, at: (t = t + (0.4 + r() * 4) * DAY), by: pick(KG)});
      }
      // по порядку и не позже «сейчас»
      for (let k = hist.length - 1; k >= 0; k--) {
        const lim = (k === hist.length - 1 ? now - 20 * 6e4 : hist[k + 1].at - 10 * 6e4);
        if (hist[k].at > lim) hist[k].at = lim;
      }
      const kind = r() < .7 ? 'box' : 'bag';
      const places = r() < .12 ? 2 : 1;
      const seed = Math.floor(r() * 1e6);
      const recv = hist[0];
      let photos = [];
      if (bid !== 'kg' && !(gi === 2 && i === 4)) {
        photos = [{id: 'g' + n + 'a', g: 1, seed, kind, n: 0, at: recv.at, by: recv.by}, {id: 'g' + n + 'b', g: 1, seed, kind, n: 1, at: recv.at + 4 * 6e4, by: recv.by}];
        if (r() < .3) photos.push({id: 'g' + n + 'c', g: 1, seed, kind, n: 2, at: recv.at + 6 * 6e4, by: recv.by});
      }
      const p = {
        id: 'p' + n, track: track(), client, batch: b ? b.id : null, w, places, desc: pick(DESC), photos, st, hist,
        bill: 0, tariff: settings.tariff, paid: false, payAt: null, payBy: null, payM: null,
        resp: st >= 3 ? pick(KG) : recv.by, note: r() < .16 ? pick(NOTES) : '', created: recv.at,
      };
      p.bill = J.billable(w, settings);
      if (st === 6 && !(gi === 0 && i === 5)) { p.paid = true; p.payAt = hist[hist.length - 1].at; p.payBy = hist[hist.length - 1].by; p.payM = pick(['Наличные', 'Наличные', 'Перевод', 'Карта']); }
      if (st === 5 && i === 11) { p.paid = true; p.payAt = hist[hist.length - 1].at + HR; p.payBy = 's2'; p.payM = 'Перевод'; }
      parcels.push(p);
    });
  });
  // особые случаи для показа
  parcels.find(p => p.batch === 'b1' && p.st === 4).note = 'Хрупкое — стекло внутри, не ставить вниз';

  const S = {ver: 1, day: T, me: 's1', settings, staff, clients, batches, parcels, notifs: [], log: []};
  const name = id => staff.find(s => s.id === id)?.name || '';
  // журнал и уведомления из истории
  for (const p of parcels) {
    p.hist.forEach((h, k) => {
      S.log.push({id: 'l' + p.id + k, at: h.at, by: h.by, a: k === 0 ? 'new' : 'st', pid: p.id, st: h.st, txt: k === 0 ? (p.batch || h.st === 0 ? 'Принята на складе в Гуанчжоу' : 'Зарегистрирована при приёмке в Бишкеке') : '→ ' + J.ST[h.st].t});
      if (settings.notify.includes(h.st)) {
        S.notifs.push(mkNotif(S, p.client, [p], h.st, h.at, h.by));
      }
    });
    if (p.paid) S.log.push({id: 'lp' + p.id, at: p.payAt, by: p.payBy, a: 'pay', pid: p.id, txt: `Оплата ${J.money(J.cost(p))}, ${p.payM.toLowerCase()}`});
  }
  S.notifs.forEach(x => { x.read = x.at < now - 1.5 * DAY || (x.client !== 'JK-0142' && r() < .5); });
  S.log.sort((a, b) => b.at - a.at);
  S.notifs.sort((a, b) => b.at - a.at);
  void name;
  return S;
};

function mkNotif(S, client, ps, st, at, by, custom) {
  let t, b;
  const B = id => S.batches.find(x => x.id === id);
  if (custom) ({t, b} = custom);
  else if (ps.length === 1) {
    const p = ps[0];
    t = J.ST[st].c;
    const extra = st === 5 ? ` · к оплате ${J.money(J.cost(p))}` : st === 1 && p.batch ? ` · партия ${J.bcode(B(p.batch))}` : st === 3 ? ' · скоро будет на складе' : '';
    b = `${p.desc} · трек …${J.tail(p.track)}${extra}`;
  } else {
    t = `${ps.length} ${J.plural(ps.length, 'посылка', 'посылки', 'посылок')}: ${J.ST[st].t.toLowerCase()}`;
    const sum = ps.reduce((a, p) => a + (p.paid ? 0 : J.cost(p)), 0);
    b = ps.map(p => '…' + J.tail(p.track)).join(', ') + (st === 5 && sum ? ` · к оплате ${J.money(sum)}` : '');
  }
  return {id: 'n' + J.uid() + Math.floor(Math.random() * 1e4), client, pids: ps.map(p => p.id), st, t, b, at, by, read: false};
}

/* ---------- хранилище ---------- */
J.S = null;
J.B = {};
const KEY = 'jk-cargo-demo-v1', KEYB = 'jk-cargo-demo-photos-v1';
const TK = new Set(['at', 'sent', 'created', 'payAt', 'since', 'day']);
const shift = (o, d) => {
  if (Array.isArray(o)) o.forEach(x => shift(x, d));
  else if (o && typeof o === 'object') for (const k in o) { if (TK.has(k) && typeof o[k] === 'number') o[k] += d; else if (o[k] && typeof o[k] === 'object') shift(o[k], d); }
};
/* принять готовое состояние; демо всегда «сегодня»: даты сдвигаются на прошедшие дни */
J.adopt = s => {
  if (!s || s.ver !== 1 || !Array.isArray(s.parcels)) return false;
  const d = J.sod() - J.sod(s.day);
  if (d) shift(s, d);
  J.S = s;
  return true;
};
J.load = hot => {
  let s = null;
  try { const raw = localStorage.getItem(KEY); if (raw) s = JSON.parse(raw); const b = localStorage.getItem(KEYB); if (b) J.B = JSON.parse(b) || {}; } catch (e) { s = null; }
  if (!s && hot && hot.state) s = hot.state;
  if (!J.adopt(s)) J.S = J.seed();
};
/* J.remote — локальный сервер синхронизации (serve.mjs), если страница открыта с localhost */
J.remote = null;
J.saveLocal = () => {
  J.S.day = J.sod();
  try { localStorage.setItem(KEY, JSON.stringify(J.S)); } catch (e) {}
  try { localStorage.setItem(KEYB, JSON.stringify(J.B)); } catch (e) {}
};
J.save = () => { J.saveLocal(); J.remote?.push(); };

/* ---------- выборки ---------- */
J.P = id => J.S.parcels.find(p => p.id === id);
J.C = code => J.S.clients.find(c => c.code === code);
J.Bt = id => J.S.batches.find(b => b.id === id);
J.staff = id => J.S.staff.find(s => s.id === id);
J.sname = id => J.staff(id)?.name || '—';
J.me = () => J.staff(J.S.me) || J.S.staff[0];
J.isAdmin = () => J.me().role === 'admin';
J.stAt = (p, st) => { for (let i = p.hist.length - 1; i >= 0; i--) if (p.hist[i].st === st) return p.hist[i]; return null; };
J.upd = p => p.hist.length ? p.hist[p.hist.length - 1].at : p.created;
J.eta = b => b.sent + b.days * DAY;
J.batchView = b => {
  const ps = J.S.parcels.filter(p => p.batch === b.id);
  const moving = ps.filter(p => p.st === 1 || p.st === 2);
  const day = Math.max(0, Math.floor((Date.now() - b.sent) / DAY));
  const f = (Date.now() - b.sent) / (b.days * DAY);
  return {id: b.id, code: J.bcode(b), route: b.route, sent: b.sent, eta: J.eta(b), days: b.days, day: Math.min(day, b.days), f: Math.min(1, f),
    late: Math.max(0, Math.floor((Date.now() - J.eta(b)) / DAY)), n: ps.length, kg: ps.reduce((a, p) => a + p.w, 0), moving: moving.length, ps};
};
J.photoCtx = p => ({code: p.client, w: p.w, track: p.track, places: p.places});
/* forClient: в кабинете клиента имя сотрудника склада не показываем */
J.photoHTML = (p, ph, forClient) => {
  if (!ph) return '';
  if (ph.g) return J.photo({...ph, byName: forClient ? '' : J.sname(ph.by)}, J.photoCtx(p));
  const src = J.B[ph.id];
  return src && /^data:image\//.test(src) ? `<img src="${J.e(src)}" alt="Фото посылки">` : `<div class="empty">${J.ic('camera')}</div>`;
};

/* ---------- действия с отменой ---------- */
let undoSnap = null;
const subs = [];
J.on = fn => subs.push(fn);
const emit = (before, meta) => { for (const fn of subs) { try { fn(before, meta); } catch (e) { console.error(e); } } };
const logE = (S, e) => { S.log.unshift({id: 'l' + J.uid(), at: Date.now(), by: S.me, ...e}); if (S.log.length > 600) S.log.length = 600; };
J.logE = logE;

J.commit = (label, fn, sub) => {
  const before = JSON.stringify(J.S);
  const res = fn(J.S);
  if (res === false) return false;
  undoSnap = {before, label};
  J.save();
  emit(before, {label, sub});
  J.toast?.(label, sub, true);
  return true;
};
/* действие клиента (прочитал уведомление): без отмены и всплывашки */
J.quiet = fn => { const before = JSON.stringify(J.S); fn(J.S); J.save(); emit(before, {quiet: true}); };
J.canUndo = () => !!undoSnap;
J.undo = () => {
  if (!undoSnap) return;
  const before = JSON.stringify(J.S);
  const lab = undoSnap.label;
  J.S = JSON.parse(undoSnap.before);
  undoSnap = null;
  J.save();
  emit(before, {undo: true});
  J.toast?.('Отменено: ' + lab, 'Всё вернулось как было, уведомление клиенту отозвано', false);
};

J.notify = (S, client, ps, st, custom) => {
  const n = mkNotif(S, client, ps, st, Date.now(), S.me, custom);
  S.notifs.unshift(n);
  return n;
};

J.setStatus = (ids, st, how) => {
  const S = J.S, now = Date.now();
  const ps = ids.map(J.P).filter(p => p && p.st !== st);
  if (!ps.length) return false;
  const label = ps.length === 1 ? `«${J.ST[st].t}» · …${J.tail(ps[0].track)}` : `«${J.ST[st].t}» · ${ps.length} ${J.plural(ps.length, 'посылка', 'посылки', 'посылок')}`;
  const willNotify = S.settings.notify.includes(st);
  const nClients = new Set(ps.map(p => p.client)).size;
  const sub = willNotify ? (nClients === 1 ? `Клиент ${ps[0].client} получил уведомление` : `${nClients} ${J.plural(nClients, 'клиент получил', 'клиента получили', 'клиентов получили')} уведомление`) : 'Уведомление по этому статусу выключено в настройках';
  return J.commit(label, S => {
    const byClient = {};
    for (const p of ps) {
      const from = p.st;
      if (st > from) for (let k = from + 1; k <= st; k++) p.hist.push(k < st ? {st: k, at: now, by: S.me, skip: 1} : {st: k, at: now, by: S.me});
      else { p.hist = p.hist.filter(h => h.st < st); p.hist.push({st, at: now, by: S.me}); }
      p.st = st;
      logE(S, {a: 'st', pid: p.id, st, txt: (st < from ? 'Возврат статуса → ' : '→ ') + J.ST[st].t + (how ? ` (${how})` : '')});
      (byClient[p.client] ||= []).push(p);
    }
    if (willNotify) for (const c in byClient) J.notify(S, c, byClient[c], st);
  }, sub);
};

J.createParcel = d => {
  const S = J.S, now = Date.now();
  const id = 'p' + J.uid();
  const st = +d.st || 0;
  const p = {
    id, track: d.track, client: d.client, batch: d.batch || null, w: +d.w, places: +d.places || 1, desc: d.desc || 'Без описания',
    photos: d.photos || [], st, hist: [{st, at: now, by: S.me}], bill: J.billable(d.w), tariff: +S.settings.tariff,
    paid: false, payAt: null, payBy: null, payM: null, resp: d.resp || S.me, note: d.note || '', created: now,
  };
  const ok = J.commit(`Посылка …${J.tail(p.track)} зарегистрирована`, S => {
    S.parcels.unshift(p);
    logE(S, {a: 'new', pid: id, txt: st >= 3 ? 'Зарегистрирована при приёмке в Бишкеке' : 'Зарегистрирована: ' + J.ST[st].t});
    if (S.settings.notify.includes(st)) J.notify(S, p.client, [p], st);
  }, `${J.kg2(p.w)} кг → ${J.money(J.cost(p))} · клиент ${p.client}`);
  return ok ? id : null;
};
J.editParcel = (id, d) => {
  const p0 = J.P(id);
  return J.commit(`Посылка …${J.tail(p0.track)} изменена`, S => {
    const p = S.parcels.find(x => x.id === id);
    const ch = [];
    if (+d.w !== p.w) { ch.push(`вес ${J.kg2(p.w)} → ${J.kg2(d.w)} кг`); p.w = +d.w; p.bill = J.billable(p.w); p.tariff = +S.settings.tariff; }
    if (d.client !== p.client) { ch.push(`клиент ${p.client} → ${d.client}`); p.client = d.client; }
    if (d.track !== p.track) { ch.push('трек-код'); p.track = d.track; }
    if (d.desc !== p.desc) { ch.push('описание'); p.desc = d.desc; }
    if (+d.places !== p.places) { ch.push(`мест ${p.places} → ${d.places}`); p.places = +d.places; }
    if ((d.batch || null) !== p.batch) { ch.push('партия'); p.batch = d.batch || null; }
    if (d.resp && d.resp !== p.resp) { ch.push('ответственный'); p.resp = d.resp; }
    if ((d.note || '') !== p.note) { ch.push('примечание'); p.note = d.note || ''; }
    if (d.photos) p.photos = d.photos;
    if (!ch.length && !d.photos) return false;
    logE(S, {a: 'edit', pid: id, txt: 'Изменено: ' + (ch.join(', ') || 'фото')});
  });
};
J.addPhotos = (id, list) => {
  const p0 = J.P(id);
  return J.commit(`Фото добавлено · …${J.tail(p0.track)}`, S => {
    const p = S.parcels.find(x => x.id === id);
    p.photos.push(...list);
    logE(S, {a: 'photo', pid: id, txt: `Фото: +${list.length}`});
  }, 'Клиент увидит фото в карточке посылки');
};
J.pay = (id, m) => {
  const p0 = J.P(id);
  return J.commit(`Оплата ${J.money(J.cost(p0))} · …${J.tail(p0.track)}`, S => {
    const p = S.parcels.find(x => x.id === id);
    Object.assign(p, {paid: true, payAt: Date.now(), payBy: S.me, payM: m});
    logE(S, {a: 'pay', pid: id, txt: `Оплата ${J.money(J.cost(p))}, ${m.toLowerCase()}`});
  });
};
J.unpay = id => J.commit('Отметка оплаты снята', S => {
  const p = S.parcels.find(x => x.id === id);
  Object.assign(p, {paid: false, payAt: null, payBy: null, payM: null});
  logE(S, {a: 'pay', pid: id, txt: 'Отметка оплаты снята'});
});
J.setResp = (id, sid) => J.commit('Ответственный: ' + J.sname(sid), S => {
  const p = S.parcels.find(x => x.id === id);
  if (p.resp === sid) return false;
  p.resp = sid;
  logE(S, {a: 'resp', pid: id, txt: 'Ответственный: ' + J.sname(sid)});
});
J.setNote = (id, txt) => J.commit('Примечание сохранено', S => {
  const p = S.parcels.find(x => x.id === id);
  if (p.note === txt) return false;
  p.note = txt;
  logE(S, {a: 'note', pid: id, txt: txt ? 'Примечание: «' + txt.slice(0, 60) + (txt.length > 60 ? '…' : '') + '»' : 'Примечание удалено'});
}, 'Видно только сотрудникам');
J.remind = id => {
  const p0 = J.P(id);
  const days = Math.max(1, Math.floor((Date.now() - (J.stAt(p0, 5)?.at || Date.now())) / DAY));
  return J.commit('Напоминание отправлено', S => {
    const p = S.parcels.find(x => x.id === id);
    J.notify(S, p.client, [p], p.st, {t: 'Посылка ждёт вас на складе', b: `${p.desc} · трек …${J.tail(p.track)} · лежит ${J.days(days)}${p.paid ? '' : ' · к оплате ' + J.money(J.cost(p))}`});
    logE(S, {a: 'notify', pid: id, txt: 'Напоминание клиенту'});
  }, `Клиент ${p0.client} получил уведомление`);
};
J.addClient = d => {
  const S = J.S;
  const max = Math.max(...S.clients.map(c => +c.code.slice(3) || 0));
  const code = 'JK-' + String(max + 1).padStart(4, '0');
  const pin = String(1000 + Math.floor(Math.random() * 9000));
  J.commit('Новый клиент ' + code, S => {
    S.clients.unshift({code, name: d.name, phone: d.phone, pin, since: Date.now()});
    logE(S, {a: 'client', txt: `Новый клиент ${code} · ${d.name}`});
  }, `PIN для входа в кабинет: ${pin}`);
  return code;
};
J.addStaff = d => J.commit('Сотрудник добавлен', S => {
  S.staff.push({id: 's' + J.uid(), name: d.name, role: d.role, loc: d.loc});
  logE(S, {a: 'staff', txt: `Новый сотрудник: ${d.name} (${d.role === 'admin' ? 'админ' : 'сотрудник'}, ${d.loc})`});
});
J.setRole = (sid, role) => J.commit('Роль изменена', S => {
  const s = S.staff.find(x => x.id === sid);
  if (s.role === role) return false;
  if (s.role === 'admin' && S.staff.filter(x => x.role === 'admin').length < 2) { J.toast?.('Нужен хотя бы один админ', 'Сначала назначьте другого админа', false); return false; }
  s.role = role;
  logE(S, {a: 'staff', txt: `${s.name}: роль «${role === 'admin' ? 'админ' : 'сотрудник'}»`});
});
const SETN = {tariff: 'тариф', rate: 'курс', min: 'мин. вес', step: 'округление', mode: 'режим округления', days: 'срок в пути', notify: 'уведомления'};
J.setSetting = (k, v) => J.commit('Настройки: ' + SETN[k], S => {
  const old = S.settings[k];
  if (JSON.stringify(old) === JSON.stringify(v)) return false;
  S.settings[k] = v;
  logE(S, {a: 'set', txt: `Настройки: ${SETN[k]} ${Array.isArray(v) ? 'изменены' : old + ' → ' + v}`});
}, k === 'tariff' ? 'Новый тариф применится к новым посылкам и при изменении веса' : '');
J.reset = () => {
  const before = JSON.stringify(J.S);
  J.S = J.seed();
  J.B = {};
  undoSnap = {before, label: 'Сброс демо'};
  J.save();
  emit(before, {reset: true});
  J.toast?.('Демо сброшено к исходным данным', 'Передумали — нажмите «Отменить»', true);
};

/* клиент прочитал уведомления */
J.readNotifs = (code, ids) => J.quiet(S => { for (const n of S.notifs) if (n.client === code && (!ids || ids.includes(n.id))) n.read = true; });

/* ---------- синхронизация с телефоном по той же ссылке (room) ---------- */
/* Сообщения до 4 КБ: шлём по одной посылке, без внутренних полей. */
J.room = null;
J.mode = 'staff';
J.peersCab = 0;
const clientSafe = p => ({id: p.id, track: p.track, client: p.client, batch: p.batch, w: p.w, places: p.places, desc: p.desc, st: p.st, bill: p.bill, tariff: p.tariff, paid: p.paid,
  photos: p.photos.filter(x => x.g).map(x => ({id: x.id, g: 1, seed: x.seed, kind: x.kind, n: x.n, at: x.at})), hist: p.hist.map(h => ({st: h.st, at: h.at})), created: p.created});
const safeNotif = n => ({id: n.id, client: n.client, pids: n.pids, st: n.st, t: n.t, b: n.b, at: n.at, read: n.read});
J.syncOut = (before) => {
  const room = J.room;
  if (!room || J.mode !== 'staff') return;
  let old;
  try { old = JSON.parse(before); } catch (e) { return; }
  const oldP = new Map(old.parcels.map(p => [p.id, JSON.stringify(p)]));
  const oldN = new Set(old.notifs.map(n => n.id)), newN = new Set(J.S.notifs.map(n => n.id));
  const ch = J.S.parcels.filter(p => oldP.get(p.id) !== JSON.stringify(p)).slice(0, 40);
  const added = J.S.notifs.filter(n => !oldN.has(n.id));
  const removed = [...oldN].filter(id => !newN.has(id));
  ch.forEach((p, i) => {
    const ns = added.filter(n => n.pids[0] === p.id).map(safeNotif);
    room.emit('parcel', {p: clientSafe(p), n: ns, x: i === 0 ? removed.slice(0, 30) : []}).catch(() => {});
  });
  added.filter(n => !ch.some(p => p.id === n.pids[0])).forEach(n => room.emit('parcel', {n: [safeNotif(n)]}).catch(() => {}));
};
J.sendClient = code => {
  if (!J.room || J.mode !== 'staff' || !J.C(code)) return;
  const ps = J.S.parcels.filter(p => p.client === code).slice(0, 30);
  const c = J.C(code);
  J.room.emit('client', {code: c.code, name: c.name, pin: c.pin}).catch(() => {});
  ps.forEach(p => J.room.emit('parcel', {p: clientSafe(p), n: J.S.notifs.filter(n => n.pids[0] === p.id).slice(0, 4).map(safeNotif)}).catch(() => {}));
};
const okStr = (v, n = 300) => typeof v === 'string' && v.length <= n;
J.applyRemote = d => {
  if (!d || typeof d !== 'object') return [];
  const fresh = [];
  J.quiet(S => {
    if (d.p && okStr(d.p.id, 40) && okStr(d.p.track, 40) && okStr(d.p.client, 20) && Number.isInteger(d.p.st) && d.p.st >= 0 && d.p.st < 7 && Array.isArray(d.p.hist) && Array.isArray(d.p.photos)) {
      const i = S.parcels.findIndex(p => p.id === d.p.id);
      const np = {resp: null, note: '', payAt: null, payBy: null, payM: null, ...(i >= 0 ? S.parcels[i] : {}), ...d.p};
      if (i >= 0) S.parcels[i] = np; else S.parcels.unshift(np);
    }
    if (Array.isArray(d.x)) S.notifs = S.notifs.filter(n => !d.x.includes(n.id));
    if (Array.isArray(d.n)) for (const n of d.n) {
      if (!n || !okStr(n.id, 60) || !okStr(n.t) || !okStr(n.b, 600) || !okStr(n.client, 20) || S.notifs.some(m => m.id === n.id)) continue;
      const nn = {id: n.id, client: n.client, pids: Array.isArray(n.pids) ? n.pids.filter(x => okStr(x, 40)) : [], st: +n.st || 0, t: n.t, b: n.b, at: +n.at || Date.now(), read: !!n.read};
      S.notifs.unshift(nn);
      if (!nn.read && Date.now() - nn.at < 6e4) fresh.push(nn);
    }
  });
  return fresh;
};
J.applyClient = d => {
  if (!d || !okStr(d.code, 20) || !okStr(d.name, 80) || !okStr(d.pin, 8)) return;
  J.quiet(S => { const c = S.clients.find(x => x.code === d.code); if (c) Object.assign(c, {name: d.name, pin: d.pin}); else S.clients.push({code: d.code, name: d.name, pin: d.pin, phone: '', since: Date.now()}); });
};
}
