/* Кабинет сотрудника: сводка, приёмка, посылки, карточка, форма, клиенты, сотрудники, журнал, уведомления, настройки. */
{
const J = window.J;
const e = J.e, ic = J.ic;
const $ = s => document.querySelector(s);
const main = $('#main');
const DAY = J.DAY;

const ui = {view: 'dashboard', arg: null, q: '', stF: 'all', bF: '', sel: new Set(), sort: 'upd', dir: -1,
  intake: {q: '', res: null, recent: []}, form: null, formFor: undefined, logF: {who: '', a: '', q: ''}, cq: '', stamp: null, animRoute: true, solo: false};

/* ---------- общие кусочки ---------- */
const stPill = (st, lg) => `<span class="st s${st}${lg ? ' lg' : ''}">${J.ST[st].s}</span>`;
const payPill = p => p.paid ? `<span class="pill ok">${ic('check')}Оплачено</span>` : p.st === 6 ? '<span class="pill bad">Долг</span>' : '<span class="pill">Оплата при выдаче</span>';
const payTxt = p => p.paid ? '<span class="paid-ok">оплачено</span>' : p.st === 6 ? '<span class="paid-due">долг</span>' : 'к оплате';
const emptyBox = (icn, title, text, btn) => `<div class="empty"><span class="ei">${ic(icn)}</span><b>${title}</b>${text ? `<p>${text}</p>` : ''}${btn || ''}</div>`;
const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер'; };
const trackHTML = t => `<span class="trk-c">${e(t.slice(0, -4))}<b>${e(t.slice(-4))}</b></span>`;
const thumb = p => `<div class="thumb">${p.photos.length ? J.photoHTML(p, p.photos[0]) : ic('camera')}</div>`;
const av = id => { const s = J.staff(id); return `<span class="av ${s && s.loc === 'Гуанчжоу' ? 'cn' : ''}" title="${e(s?.name || '')}">${e(J.initials(s?.name || '?'))}</span>`; };
const pLink = p => p ? `<a href="#p-${e(p.id)}">…${e(J.tail(p.track))} · ${e(p.client)}</a>` : '';
const clientOpts = () => `<datalist id="clientlist">${J.S.clients.map(c => `<option value="${e(c.code)}">${e(c.name)}</option>`).join('')}</datalist>`;
const staffOpts = sel => J.S.staff.map(s => `<option value="${e(s.id)}" ${s.id === sel ? 'selected' : ''}>${e(s.name)} · ${e(s.loc)}</option>`).join('');
const batchOpts = sel => J.S.batches.slice().sort((a, b) => b.sent - a.sent).map(b => `<option value="${e(b.id)}" ${b.id === sel ? 'selected' : ''}>${e(J.bcode(b))} · ${J.date(b.sent)} · ${b.route === 'torugart' ? 'Торугарт' : 'Иркештам'}</option>`).join('');
const WD = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const MONG = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const today = () => { const d = new Date(); return `${WD[d.getDay()]}, ${d.getDate()} ${MONG[d.getMonth()]}`; };
const cell = code => { const n = parseInt(String(code).replace(/\D/g, ''), 10) || 0; return 'ABCDEF'[n % 6] + '-' + String(n % 40 + 1).padStart(2, '0'); };

/* ---------- фильтры посылок ---------- */
const FILT = {
  all: () => true, work: p => p.st < 6, transit: p => p.st === 1 || p.st === 2, kgs: p => p.st === 3 || p.st === 4,
  unpaid: p => !p.paid, nophoto: p => !p.photos.length && p.st < 6,
};
for (let i = 0; i < 7; i++) FILT['s' + i] = p => p.st === i;
const FLAB = {work: 'В работе', transit: 'В пути', kgs: 'На складе КР', nophoto: 'Без фото'};
const searchP = (ps, q) => {
  q = q.trim().toLowerCase();
  if (!q) return ps;
  return ps.filter(p => {
    const c = J.C(p.client), b = J.Bt(p.batch);
    return p.track.toLowerCase().includes(q) || p.client.toLowerCase().includes(q) || (c && c.name.toLowerCase().includes(q)) || (b && J.bcode(b).toLowerCase().includes(q)) || p.desc.toLowerCase().includes(q);
  });
};
const filtered = () => {
  let ps = J.S.parcels.filter(p => (FILT[ui.stF] || FILT.all)(p) && (!ui.bF || (ui.bF === 'none' ? !p.batch : p.batch === ui.bF)));
  ps = searchP(ps, ui.q);
  const k = ui.sort, d = ui.dir;
  const val = {upd: J.upd, w: p => p.w, cost: J.cost, st: p => p.st, client: p => p.client, track: p => J.tail(p.track)};
  const f = val[k] || J.upd;
  return ps.slice().sort((a, b) => { const x = f(a), y = f(b); return (x > y ? 1 : x < y ? -1 : 0) * d; });
};

/* ---------- этикетка ---------- */
const shipLabel = p => {
  const c = J.C(p.client), b = J.Bt(p.batch), cost = J.cost(p);
  return `<article class="ship" aria-label="Этикетка посылки">
    <div class="top"><b>ЖҮК</b><span>Гуанчжоу → Бишкек</span></div>
    <div class="code"><small>Код клиента</small><b>${e(p.client)}</b><span>${e(c ? c.name : 'клиент не найден')}</span><div class="stamp s${p.st} ${ui.stamp === p.id ? 'hit' : ''}">${J.ST[p.st].t}</div></div>
    <div class="g">
      <div><small>Откуда</small><b>Гуанчжоу</b><span>склад 广州仓</span></div>
      <div><small>Куда</small><b>Бишкек</b><span>склад КР · ячейка ${cell(p.client)}</span></div>
      <div><small>Партия</small><b>${e(J.bcode(b))}</b><span>${b ? 'отправлена ' + J.date(b.sent) : 'без партии'}</span></div>
      <div><small>Вес</small><b>${J.kg2(p.w)} кг</b><span>к оплате за ${J.kg2(p.bill)} кг</span></div>
      <div><small>Тариф</small><b>${J.money(p.tariff)}</b><span>за кг · мест ${p.places}</span></div>
      <div class="tot"><small>Сумма</small><b>${J.money(cost)}</b><span>≈ ${J.som(cost)}</span></div>
    </div>
    <div class="bc">${J.barcode(p.track)}<span class="mono">${e(p.track)}</span></div>
  </article>`;
};
const capPhoto = (p, i) => {
  const ph = p.photos[i];
  if (!ph) return '';
  return `<span>Фото ${i + 1} из ${p.photos.length}${ph.g ? ['', ' · на весах', ' · этикетка'][ph.n || 0] : ''}</span><span>${e(J.sname(ph.by))} · ${ph.g ? 'склад Гуанчжоу' : 'загружено'} · ${J.when(ph.at)}</span>`;
};
const gallery = p => {
  const upl = `<span class="btn sm filebtn">${ic('camera')} Добавить фото<input type="file" accept="image/*" multiple data-upl="${e(p.id)}" aria-label="Добавить фото"></span>`;
  if (!p.photos.length) return `<div class="gal"><div class="nophoto">${ic('camera', 'big')}<div><b>Нет фото</b><div class="note">Без фото клиент не видит, что пришло. Сфотографируйте посылку.</div></div>${upl}</div></div>`;
  return `<div class="gal" data-gal tabindex="-1">
    <div class="tr" id="galtr">${p.photos.map((ph, i) => `<figure data-i="${i}">${J.photoHTML(p, ph)}</figure>`).join('')}</div>
    ${p.photos.length > 1 ? `<button type="button" class="nb l" data-act="gal" data-d="-1" aria-label="Предыдущее фото">${ic('back')}</button><button type="button" class="nb r" data-act="gal" data-d="1" aria-label="Следующее фото">${ic('chev')}</button>` : ''}
    <div class="cap" id="galcap">${capPhoto(p, 0)}</div>
    <div class="thumbs">${p.photos.map((ph, i) => `<button type="button" data-act="galgo" data-i="${i}" aria-current="${i === 0}" aria-label="Фото ${i + 1}">${J.photoHTML(p, ph)}</button>`).join('')}${upl}</div>
  </div>`;
};
const tracker = p => `<ol class="trk">${J.ST.map((s, i) => {
  const h = J.stAt(p, i);
  const cls = i < p.st ? 'done' : i === p.st ? 'cur s' + i : 'todo';
  const b = J.Bt(p.batch);
  const hint = !h && i < p.st ? 'нет записи' : h ? `${e(J.sname(h.by))}${h.skip ? ' · отмечено вместе со следующим' : ''}` : (i === 3 && b && p.st < 3 ? `ожидается около ${J.date(J.eta(b))} (расчёт)` : '');
  return `<li class="${cls}"><span class="dot">${i < p.st || (i === 6 && p.st === 6) ? ic('check') : i + 1}</span><div><div class="t">${s.t}</div>${hint ? `<div class="m">${hint}</div>` : ''}</div><time>${h ? J.when(h.at) : ''}</time></li>`;
}).join('')}</ol>`;

/* ---------- виды ---------- */
const V = {};

V.dashboard = () => {
  const S = J.S, ps = S.parcels;
  const work = ps.filter(p => p.st < 6), transit = ps.filter(FILT.transit), kgs = ps.filter(FILT.kgs), ready = ps.filter(p => p.st === 5);
  const kg = work.reduce((a, p) => a + p.w, 0);
  const unpaid = ps.filter(p => !p.paid), unpaidSum = unpaid.reduce((a, p) => a + J.cost(p), 0);
  const readyDue = ready.filter(p => !p.paid).reduce((a, p) => a + J.cost(p), 0);
  const bv = S.batches.map(J.batchView).filter(b => b.moving > 0);
  const arrivedWaiting = ps.filter(p => p.st === 3).length;
  // требует внимания
  const late = bv.filter(b => b.late > 0 || b.f >= 1);
  const nophoto = work.filter(p => !p.photos.length);
  const stale = ready.filter(p => (Date.now() - (J.stAt(p, 5)?.at || Date.now())) > 3 * DAY);
  const debts = ps.filter(p => p.st === 6 && !p.paid);
  const attN = late.length + nophoto.length + stale.length + debts.length;
  const li = (p, why, btn, bad) => `<li data-open="${e(p.id)}">${thumb(p)}<div><h4>${trackHTML(p.track)} · ${e(p.client)}</h4><div class="why ${bad ? 'bad' : ''}">${why}</div></div>${btn || ic('chev')}</li>`;
  const grp = (icn, t, n, cls = '') => `<li class="grp ${cls}"><span class="gi">${ic(icn)}</span>${t}<em>${n}</em></li>`;
  let att = '';
  if (late.length) att += grp('truck', 'Партия по расчёту уже должна быть в Бишкеке', late.length, 'bad') + late.map(b => `<li data-go="parcels" data-batch-f="${e(b.id)}"><div class="thumb ico">${ic('truck')}</div><div><h4>${e(b.code)} · ${b.moving} ${J.plural(b.moving, 'посылка', 'посылки', 'посылок')} всё ещё «в пути»</h4><div class="why bad">Срок ${b.days} дн. истёк ${b.late ? J.days(b.late) + ' назад' : 'сегодня'} — проверьте и отметьте прибытие</div></div><button type="button" class="btn sm red" data-act="batch-st" data-b="${e(b.id)}" data-st="3">${ic('check')} Прибыло в КР</button></li>`).join('');
  if (stale.length) att += grp('clock', 'Лежат готовыми больше 3 дней', stale.length, 'amb') + stale.map(p => li(p, `готова ${J.days(Math.floor((Date.now() - J.stAt(p, 5).at) / DAY))} · ${e(J.C(p.client)?.name || '')}`, `<button type="button" class="btn sm" data-act="remind" data-id="${e(p.id)}">${ic('send')} Напомнить</button>`)).join('');
  if (nophoto.length) att += grp('camera', 'Без фото — клиент не видит, что пришло', nophoto.length) + nophoto.map(p => li(p, `${J.ST[p.st].s} · ${e(p.desc)}`)).join('');
  if (debts.length) att += grp('cash', 'Выданы без оплаты', debts.length, 'bad') + debts.map(p => li(p, `долг ${J.money(J.cost(p))} · выдана ${J.when(J.upd(p))}`, '', true)).join('');
  const feed = S.log.slice(0, 8).map(l => `<li>${av(l.by)}<div class="t"><b>${e(J.sname(l.by))}</b> · ${e(l.txt)} ${pLink(J.P(l.pid))}</div><time>${J.ago(l.at)}</time></li>`).join('');
  const nb = bv.length;
  const lateN = bv.filter(b => b.late > 0).length;
  const blist = bv.slice().sort((a, b) => b.f - a.f).map(b => `<li data-go="parcels" data-batch-f="${e(b.id)}"><div><b>${e(b.code)}</b> <span class="m">· через ${b.route === 'torugart' ? 'Торугарт' : 'Иркештам'}</span><div class="m">${b.moving} ${J.plural(b.moving, 'посылка', 'посылки', 'посылок')} · отправлена ${J.date(b.sent)}</div></div><div class="r">${b.late > 0 ? `<span class="pill bad">+${J.days(b.late)}</span>` : `день ${b.day} из ${b.days}`}<div class="m">${b.late > 0 ? 'срок прошёл' : 'ждём ≈ ' + J.date(b.eta)}</div></div><span class="bprog s2 ${b.late > 0 ? 'late' : ''}"><i style="width:${Math.max(4, Math.round(b.f * 100))}%"></i></span></li>`).join('');
  const sum = [ready.length ? `${ready.length} ${J.plural(ready.length, 'посылка ждёт', 'посылки ждут', 'посылок ждут')} клиентов` : '', lateN ? `${lateN} ${J.plural(lateN, 'партия опаздывает', 'партии опаздывают', 'партий опаздывают')}` : '', arrivedWaiting ? `${arrivedWaiting} ждут приёмки` : ''].filter(Boolean).join(' · ') || 'всё спокойно';
  return `
  <div class="head"><div><h1>${greet()}, ${e(J.me().name.split(' ')[0])}</h1><p class="sub">${today()} · ${sum}</p></div>
    <div class="acts"><a class="btn" href="#intake">${ic('scan')} Приёмка <kbd>S</kbd></a><a class="btn red" href="#new">${ic('plus')} Новая посылка <kbd>N</kbd></a></div></div>
  <div class="kpis">
    <a class="kpi" href="#parcels" data-go="parcels" data-f="work"><small>В работе</small><b>${work.length}</b><span>${J.plural(work.length, 'посылка', 'посылки', 'посылок')}</span></a>
    <a class="kpi" href="#parcels" data-go="parcels" data-f="transit"><small><i class="dot s2"></i>В пути</small><b>${transit.length}</b><span>${nb} ${J.plural(nb, 'партия', 'партии', 'партий')}</span></a>
    <a class="kpi" href="#parcels" data-go="parcels" data-f="kgs"><small><i class="dot s4"></i>На складе КР</small><b>${kgs.length}</b><span>${arrivedWaiting ? arrivedWaiting + ' ждут приёмки' : 'разобрать и выдать'}</span></a>
    <a class="kpi hot" href="#parcels" data-go="parcels" data-f="s5"><small>Готово к выдаче</small><b>${ready.length}</b><span>${readyDue ? 'к оплате ' + J.money0(readyDue) : 'всё оплачено'}</span></a>
    <div class="kpi"><small>Вес в работе</small><b>${J.int(Math.round(kg))}</b><span>кг</span></div>
    <a class="kpi" href="#parcels" data-go="parcels" data-f="unpaid"><small>Не оплачено</small><b>${J.money0(unpaidSum)}</b><span>≈ ${J.som(unpaidSum)}</span></a>
  </div>
  <section class="route" aria-label="Схема маршрута с партиями в пути">
    <div class="rh"><h2>Партии в пути <span>· ${nb} ${J.plural(nb, 'партия', 'партии', 'партий')}, ${transit.length} ${J.plural(transit.length, 'посылка', 'посылки', 'посылок')}</span></h2>
      <div class="legend"><span><i class="s2"></i>в пути</span><span><i class="late"></i>опаздывает</span><span><i class="s0"></i>ждут отправки</span></div></div>
    <div class="map"><svg id="routesvg" role="img" aria-label="Партии на схеме маршрута Гуанчжоу — Кашгар — Торугарт или Иркештам — Бишкек"></svg></div>
    ${nb ? `<ul class="blist">${blist}</ul>` : `<div class="blist">${emptyBox('truck', 'Сейчас в пути ничего нет', '')}</div>`}
    <div class="cap"><span><b>Это расчёт, а не GPS:</b> место на схеме = дни с отправки ÷ срок в пути</span><span>Нажмите на партию — откроются её посылки</span></div>
  </section>
  <div class="cols">
    <section class="lab"><header><h3>Требует внимания ${attN ? `<span class="cnt">${attN}</span>` : ''}</h3></header>${attN ? `<ul class="att">${att}</ul>` : emptyBox('check', 'Ничего срочного', 'Все партии в срок, у посылок есть фото.')}</section>
    <section class="lab"><header><h3>Последние действия</h3><a class="btn sm ghost" href="#log">Весь журнал ${ic('chev')}</a></header><ul class="feed">${feed}</ul></section>
  </div>`;
};
const routeModel = () => {
  const items = J.S.batches.map(J.batchView).filter(b => b.moving > 0).map(b => ({...b, n: b.moving, kg: b.ps.filter(p => p.st === 1 || p.st === 2).reduce((a, p) => a + p.w, 0)}));
  const pend = J.S.parcels.filter(p => p.st === 0 && !p.batch);
  return {items, pend: {n: pend.length, kg: pend.reduce((a, p) => a + p.w, 0)}};
};
let routeRO = null;
const drawRoute = () => {
  const svg = $('#routesvg');
  if (!svg) return;
  const anim = ui.animRoute;
  ui.animRoute = false;
  J.drawRoute(svg, routeModel(), anim);
  if (routeRO) routeRO.disconnect();
  let w0 = svg.clientWidth;
  routeRO = new ResizeObserver(() => { if (Math.abs(svg.clientWidth - w0) > 4) { w0 = svg.clientWidth; J.drawRoute(svg, routeModel(), false); } });
  routeRO.observe(svg);
};

/* ----- приёмка ----- */
const findTrack = q => {
  q = q.trim().toUpperCase().replace(/\s+/g, '');
  if (!q) return [];
  const exact = J.S.parcels.filter(p => p.track.toUpperCase() === q);
  if (exact.length) return exact;
  return q.length >= 3 ? J.S.parcels.filter(p => p.track.toUpperCase().endsWith(q)) : [];
};
const intakeRes = () => {
  const r = ui.intake.res;
  if (!r) return `<section class="lab">${emptyBox('scan', 'Сканер ждёт посылку', 'Наведите сканер на штрихкод или введите 4 последние цифры трек-кода. Для показа — «Демо: посылка из партии».')}</section>`;
  if (r.type === 'many') {
    const ps = r.ids.map(J.P).filter(Boolean);
    return `<section class="lab"><header><h3>Нашлось ${ps.length} по «…${e(r.q)}» — выберите</h3></header><ul class="picklist">${ps.map(p => `<li data-act="pick" data-id="${e(p.id)}">${thumb(p)}<div>${trackHTML(p.track)}<div class="note">${e(p.client)} · ${e(J.C(p.client)?.name || '')} · ${e(p.desc)}</div></div>${stPill(p.st)}</li>`).join('')}</ul></section>`;
  }
  if (r.type === 'short') return `<section class="lab"><div class="empty">По «${e(r.q)}» ничего не нашлось. Для поиска по хвосту введите минимум 3 цифры, для регистрации — полный трек-код.</div></section>`;
  if (r.type === 'none') return quickForm(r.q);
  const p = J.P(r.id);
  if (!p) return '';
  const c = J.C(p.client);
  let act;
  if (r.type === 'done') {
    act = `<div class="okbig">${ic('check')}<div><b>Принято на склад в Бишкеке</b><div>${e(p.client)} · ${e(c?.name || '')} — клиент уже получил уведомление</div></div></div>
      <div class="cellbig"><small>Положите в ячейку</small><b>${cell(p.client)}</b></div>
      <div class="row"><button type="button" class="btn yel" data-act="st" data-id="${e(p.id)}" data-st="5">${ic('arrow')} Сразу «Готово к выдаче»</button><a class="btn" href="#p-${e(p.id)}">Открыть карточку</a></div>
      <p class="note">Сканер снова готов — можно сканировать следующую посылку.</p>`;
  } else if (p.st < 4) {
    act = `<div class="row">${stPill(p.st, true)}<span class="note">${e(p.client)} · ${e(c?.name || '')}</span></div>
      <button type="button" class="btn red big wide" data-act="accept" data-id="${e(p.id)}">${ic('check')} Принять на склад в КР <kbd>Enter</kbd></button>
      <div class="cellbig"><small>Ячейка</small><b>${cell(p.client)}</b></div>
      <p class="note">Статус станет «На складе в Кыргызстане»${J.S.settings.notify.includes(4) ? ', клиент сразу получит уведомление' : ''}.</p>
      <a class="btn sm ghost" href="#p-${e(p.id)}" style="justify-self:start">Открыть карточку ${ic('chev')}</a>`;
  } else {
    const h = J.stAt(p, p.st);
    act = `<div class="row">${stPill(p.st, true)}</div><p>${p.st === 4 ? 'Уже на складе' : p.st === 5 ? 'Уже готова к выдаче' : 'Уже выдана клиенту'}${h ? ' · ' + J.when(h.at) + ' · ' + e(J.sname(h.by)) : ''}</p>
      ${p.st < 6 ? `<button type="button" class="btn ${p.st + 1 === 5 ? 'yel' : 'red'} big wide" data-act="st" data-id="${e(p.id)}" data-st="${p.st + 1}">${ic('arrow')} ${J.ST[p.st + 1].t}</button>` : ''}
      <a class="btn sm ghost" href="#p-${e(p.id)}" style="justify-self:start">Открыть карточку ${ic('chev')}</a>`;
  }
  return `<div class="found">${shipLabel(p)}<section class="lab"><header><h3>${r.type === 'done' ? 'Готово' : 'Посылка найдена'}</h3><span class="note">${e(p.desc)}</span></header><div class="pad" style="display:grid;gap:14px">${act}</div></section></div>`;
};
const quickForm = q => {
  const f = ui.qf || (ui.qf = {client: '', w: '', desc: '', photos: []});
  return `<section class="lab"><header><h3>Трек …${e(J.tail(q))} не найден — быстрая регистрация</h3><span class="note">посылка без записи из Китая</span></header>
  <form class="pad" id="quickform" style="display:grid;gap:14px">
    <div class="grid2">
      <label class="f" for="qf-track">Трек-код<input class="in mono" id="qf-track" value="${e(q)}" required autocomplete="off"></label>
      <label class="f" for="qf-client">Код клиента<input class="in" id="qf-client" list="clientlist" placeholder="JK-0142" value="${e(f.client)}" required autocomplete="off"><span class="hint" id="qf-cname">${cname(f.client)}</span></label>
      <label class="f" for="qf-w">Вес, кг<input class="in" id="qf-w" type="number" step="0.01" min="0.01" inputmode="decimal" value="${e(f.w)}" required><span class="hint" id="qf-calc">${qcalc(f.w)}</span></label>
      <label class="f" for="qf-desc">Что внутри<input class="in" id="qf-desc" value="${e(f.desc)}" placeholder="Например: обувь"></label>
    </div>
    <div class="f">Фото<div class="upl" id="qf-photos">${photoThumbs(f.photos, 'qf')}<span class="btn sm filebtn">${ic('camera')} Снять или выбрать<input type="file" accept="image/*" capture="environment" multiple id="qf-file"></span><button type="button" class="btn sm ghost" data-act="demo-photo" data-for="qf">Демо-фото</button></div></div>
    <div class="row"><button class="btn red big" type="submit">${ic('check')} Зарегистрировать и принять</button><span class="note">Статус: «На складе в Кыргызстане»</span></div>
  </form>${clientOpts()}</section>`;
};
const cname = code => { const c = J.C(String(code).trim().toUpperCase()); return code ? (c ? `${e(c.name)} · ${J.S.parcels.filter(p => p.client === c.code && p.st < 6).length} в работе` : '<span class="warn">Клиент не найден</span>') : ''; };
const qcalc = w => { w = parseFloat(String(w).replace(',', '.')); return w > 0 ? `к оплате ${J.kg2(J.billable(w))} кг × ${J.money(J.S.settings.tariff)} = <b>${J.money(J.billable(w) * J.S.settings.tariff)}</b>` : ''; };
const photoThumbs = (list, k) => list.map((ph, i) => `<span class="thumb" title="Фото ${i + 1}">${ph.g ? J.photo({...ph, byName: J.me().name}, formCtx(k)) : `<img src="${e(J.B[ph.id] || '')}" alt="">`}</span>`).join('');
const formCtx = k => k === 'qf'
  ? {code: (ui.qf?.client || '').toUpperCase() || 'JK-????', w: parseFloat(ui.qf?.w) || 0, track: ui.intake.res?.q || '', places: 1}
  : {code: (ui.form?.client || '').toUpperCase() || 'JK-????', w: parseFloat(ui.form?.w) || 0, track: ui.form?.track || '', places: +ui.form?.places || 1};
V.intake = () => {
  const todayN = J.S.log.filter(l => l.a === 'st' && l.st === 4 && l.at >= J.sod()).length + J.S.log.filter(l => l.a === 'new' && l.at >= J.sod() && /Бишкеке/.test(l.txt)).length;
  const wait = J.S.parcels.filter(p => p.st >= 1 && p.st <= 3).length;
  return `
  <div class="head"><div><h1>Приёмка в Бишкеке</h1><p class="sub">Сканер работает как клавиатура: код и Enter. Можно ввести последние цифры трек-кода.</p></div>
    <div class="istats"><span class="pill">Принято сегодня: <b>${todayN}</b></span><span class="pill">Едут в Бишкек: <b>${wait}</b></span></div></div>
  <form class="scan" id="scanform" autocomplete="off">
    <label for="scan"><span>Трек-код</span><span class="live"><i></i>Сканер готов</span></label>
    <input id="scan" spellcheck="false" placeholder="Отсканируйте штрихкод" value="${e(ui.intake.q)}" autocomplete="off">
    <div class="laser"></div>
    <div class="help"><span>Enter — найти · Esc — очистить</span><span class="row" style="gap:8px"><button type="button" class="btn sm" data-act="demo-scan">${ic('scan')} Демо: посылка из партии</button><button type="button" class="btn sm ghost" data-act="demo-unknown">Демо: незнакомый трек</button></span></div>
  </form>
  <div id="scanres">${intakeRes()}</div>
  ${ui.intake.recent.length ? `<section class="lab"><header><h3>Принято за эту смену <span class="cnt">${ui.intake.recent.length}</span></h3></header><ul class="picklist">${ui.intake.recent.map(J.P).filter(Boolean).map(p => `<li data-open="${e(p.id)}">${thumb(p)}<div>${trackHTML(p.track)}<div class="note">${e(p.client)} · ячейка ${cell(p.client)}</div></div>${stPill(p.st)}</li>`).join('')}</ul></section>` : ''}`;
};

/* ----- посылки ----- */
const chips = () => {
  const base = J.S.parcels.filter(p => !ui.bF || (ui.bF === 'none' ? !p.batch : p.batch === ui.bF));
  const sp = searchP(base, ui.q);
  const n = k => sp.filter(FILT[k]).length;
  const chip = (k, t, cls = '', dot = '') => `<button type="button" class="chip ${cls}" data-act="stf" data-f="${k}" aria-pressed="${ui.stF === k}">${dot}${t} <em>${n(k)}</em></button>`;
  let h = FLAB[ui.stF] ? chip(ui.stF, FLAB[ui.stF] + ' ×') : '';
  h += chip('all', 'Все') + J.ST.map((s, i) => chip('s' + i, s.s, i === 5 ? 'y' : '', i === 5 ? '' : `<i class="dot s${i}"></i>`)).join('') + chip('unpaid', 'Не оплачено');
  return h;
};
const sortTh = (k, t, cls = '') => `<th class="${cls}" ${ui.sort === k ? `aria-sort="${ui.dir < 0 ? 'descending' : 'ascending'}"` : ''}><button type="button" data-act="sort" data-k="${k}">${t}${ui.sort === k ? (ui.dir < 0 ? ' ↓' : ' ↑') : ''}</button></th>`;
const pRows = (ps, noClient) => ps.map(p => {
  const c = J.C(p.client), b = J.Bt(p.batch);
  return `<tr data-open="${e(p.id)}" class="${ui.sel.has(p.id) ? 'on' : ''}">
    <td class="cb"><input type="checkbox" data-sel="${e(p.id)}" ${ui.sel.has(p.id) ? 'checked' : ''} aria-label="Выбрать ${e(p.track)}"></td>
    <td class="pc"><div class="pp">${thumb(p)}<div>${trackHTML(p.track)}<div class="d">${b ? `<span class="tag">${e(J.bcode(b))}</span> ` : ''}${e(p.desc)}</div></div></div></td>
    ${noClient ? '' : `<td class="cl"><b>${e(p.client)}</b><small>${e(c?.name || '')}</small></td>`}
    <td class="r num w">${J.kg2(p.w)} кг</td>
    <td class="r num sum"><b>${J.money(J.cost(p))}</b><div class="sub2" style="justify-content:flex-end">${payTxt(p)}</div></td>
    <td class="stc">${stPill(p.st)}<div class="sub2">${J.ago(J.upd(p))}</div></td>
  </tr>`;
}).join('');
const pTable = (ps, noClient) => {
  if (!ps.length) return emptyBox('search', 'Ничего не нашлось', 'Измените поиск или сбросьте фильтры.', ui.q || ui.stF !== 'all' || ui.bF ? `<button type="button" class="btn sm" data-act="clear-f">${ic('x')} Сбросить фильтры</button>` : '');
  const all = ps.length && ps.every(p => ui.sel.has(p.id));
  return `<table class="tbl stack prow"><thead><tr><th class="cb"><input type="checkbox" data-selall ${all ? 'checked' : ''} aria-label="Выбрать все"></th>${sortTh('track', 'Посылка')}${noClient ? '' : sortTh('client', 'Клиент')}${sortTh('w', 'Вес', 'r w')}${sortTh('cost', 'Сумма', 'r')}${sortTh('upd', 'Статус')}</tr></thead><tbody>${pRows(ps, noClient)}</tbody></table>`;
};
const bulkBar = () => {
  const sel = [...ui.sel].map(J.P).filter(Boolean);
  let out = '';
  if (ui.bF && ui.bF !== 'none' && J.Bt(ui.bF)) {
    const b = J.batchView(J.Bt(ui.bF));
    const minSt = b.ps.length ? Math.min(...b.ps.map(p => p.st)) : 6;
    out += `<div class="bulk inline"><div class="bi"><b>Партия ${e(b.code)}</b><span>${b.n} ${J.plural(b.n, 'посылка', 'посылки', 'посылок')} · ${J.kg(b.kg)} кг · отправлена ${J.date(b.sent)} через ${b.route === 'torugart' ? 'Торугарт' : 'Иркештам'} · ${b.late ? `<b style="font:inherit;color:var(--red)">срок истёк ${J.days(b.late)} назад</b>` : b.f >= 1 ? 'по расчёту уже прибыла' : `день ${b.day} из ${b.days}, ждём ≈ ${J.date(b.eta)}`}</span><span class="bprog s2 ${b.late ? 'late' : ''}"><i style="width:${Math.max(4, Math.round(b.f * 100))}%"></i></span></div>
      <div class="acts"><button type="button" class="btn sm" data-act="sel-batch">Выбрать всю партию</button>
      ${minSt < 6 ? `<button type="button" class="btn red sm" data-act="batch-st" data-b="${e(b.id)}" data-st="${minSt + 1}">${ic('check')} Вся партия → «${J.ST[minSt + 1].s}»</button>` : ''}
      <button type="button" class="btn ghost sm" data-act="clear-f" aria-label="Убрать фильтр по партии">${ic('x')}</button></div></div>`;
  }
  if (sel.length) {
    const kg = sel.reduce((a, p) => a + p.w, 0);
    const minSt = Math.min(...sel.map(p => p.st));
    const def = Math.min(6, minSt + 1);
    out += `<div class="bulk float" role="region" aria-label="Выбранные посылки"><span class="cnt">${sel.length}</span><span>выбрано · ${J.kg(kg)} кг</span>
      <label class="sr" for="bulkst">Новый статус</label><select class="sel" id="bulkst">${J.ST.map((s, i) => `<option value="${i}" ${i === def ? 'selected' : ''}>→ ${s.t}</option>`).join('')}</select>
      <button type="button" class="btn yel sm" data-act="bulk">${ic('check')} Применить</button>
      <button type="button" class="btn ghost sm" data-act="bulk-clear">${ic('x')} Снять</button></div>`;
  }
  return out;
};
V.parcels = () => {
  const ps = J.S.parcels;
  const ready = ps.filter(p => p.st === 5).length;
  return `
  <div class="head"><div><h1>Посылки</h1><p class="sub">${ps.length} всего · ${ps.filter(p => p.st < 6).length} в работе · ${ready} готовы к выдаче</p></div>
    <div class="acts"><a class="btn red" href="#new">${ic('plus')} Новая посылка <kbd>N</kbd></a></div></div>
  <div class="tools">
    <div class="search">${ic('search')}<label class="sr" for="q">Поиск посылок</label><input class="in" id="q" type="search" placeholder="Трек, код клиента, имя, партия или что внутри" value="${e(ui.q)}" autocomplete="off"></div>
    <label class="sr" for="bf">Партия</label><select class="sel" id="bf" style="width:auto;flex:0 1 auto"><option value="">Все партии</option><option value="none" ${ui.bF === 'none' ? 'selected' : ''}>Без партии</option>${batchOpts(ui.bF)}</select>
  </div>
  <div class="chips" id="chips" role="group" aria-label="Фильтр по статусу">${chips()}</div>
  <div id="bulkbox">${bulkBar()}</div>
  <section class="lab"><div class="scroll" id="ptable">${pTable(filtered())}</div></section>
  <p class="note">Отметьте несколько посылок галочками — снизу появится панель, чтобы сменить статус всем сразу.</p>`;
};
const refreshParcels = () => {
  const t = $('#ptable'); if (t) t.innerHTML = pTable(filtered());
  const c = $('#chips'); if (c) c.innerHTML = chips();
  const b = $('#bulkbox'); if (b) b.innerHTML = bulkBar();
};

/* ----- карточка ----- */
V.parcel = () => {
  const p = J.P(ui.arg);
  if (!p) return `<div class="head"><h1>Посылка не найдена</h1></div><a class="btn" href="#parcels">К списку посылок</a>`;
  const c = J.C(p.client), S = J.S;
  const next = p.st < 6 ? p.st + 1 : null;
  const notifs = S.notifs.filter(n => n.pids.includes(p.id));
  const hist = S.log.filter(l => l.pid === p.id);
  const cost = J.cost(p);
  const nextNote = next === null ? '' : S.settings.notify.includes(next) ? `Клиент ${e(p.client)} сразу получит уведомление` : 'Уведомление по этому статусу выключено в настройках';
  return `
  <div class="head"><div><a href="#parcels" class="crumb">${ic('back')} Посылки</a><div class="ptitle"><h1>${e(p.track)}</h1>${stPill(p.st, true)}</div><p class="sub">${e(p.desc)} · ${p.places} ${J.plural(p.places, 'место', 'места', 'мест')} · создана ${J.when(p.created)} · клиент <a href="#c-${e(p.client)}">${e(p.client)}</a></p></div>
    <div class="acts"><button type="button" class="btn" data-act="as-client" data-id="${e(p.id)}">${ic('eye')} Глазами клиента</button><a class="btn" href="#edit-${e(p.id)}">${ic('edit')} Изменить</a></div></div>
  <div class="pcard">
    <div class="pcol">${shipLabel(p)}${gallery(p)}</div>
    <div class="pcol">
      <section class="lab"><header><h3>Движение посылки</h3><span class="note">статус меняет только сотрудник</span></header>
        ${tracker(p)}
        <div class="nextbox">
          ${next !== null ? `<button type="button" class="btn ${next === 5 ? 'yel' : 'red'} big wide" data-act="next" data-id="${e(p.id)}">${ic('arrow')} ${next === 6 ? 'Выдать клиенту' : 'Следующий: ' + J.ST[next].t} <kbd>Ctrl+Enter</kbd></button><p class="note">${nextNote}${next === 6 && !p.paid ? ' · <b style="color:var(--red)">не оплачено</b> — отметьте оплату ниже' : ''}</p>` : `<p><b>Выдано клиенту</b> ${J.when(J.upd(p))}</p>`}
          <div class="fixst"><label for="setst" class="note">Ошиблись? Поставить статус:</label><select class="sel" id="setst" data-id="${e(p.id)}">${J.ST.map((s, i) => `<option value="${i}" ${i === p.st ? 'selected' : ''}>${s.t}</option>`).join('')}</select></div>
        </div>
      </section>
      <section class="lab"><header><h3>Оплата</h3>${payPill(p)}</header><div class="pad" style="display:grid;gap:12px">
        ${p.paid ? `<p><b class="paybig">${J.money(cost)}</b></p><p class="note">${e(p.payM || '')} · ${J.when(p.payAt)} · принял(а) ${e(J.sname(p.payBy))}</p><div><button type="button" class="btn sm ghost" data-act="unpay" data-id="${e(p.id)}">Снять отметку оплаты</button></div>`
          : `<div class="row" style="justify-content:space-between"><b class="paybig">${J.money(cost)}</b><span class="note">≈ ${J.som(cost)} · ${J.kg2(p.bill)} кг × ${J.money(p.tariff)}</span></div>
             <div class="row" style="gap:8px">${['Наличные', 'Перевод', 'Карта'].map(m => `<button type="button" class="btn sm" data-act="pay" data-id="${e(p.id)}" data-m="${m}">${ic('cash')} ${m}</button>`).join('')}</div><p class="note">Обычно оплачивают при выдаче.</p>`}
      </div></section>
      <section class="lab private"><header><h3>${ic('lock')} Только для сотрудников</h3><span class="note">клиент этого не видит</span></header><div class="pad" style="display:grid;gap:12px">
        <label class="f" for="resp">Ответственный<select class="sel" id="resp" data-id="${e(p.id)}">${staffOpts(p.resp)}</select></label>
        <label class="f" for="note">Примечание<textarea class="in" id="note" placeholder="Например: хрупкое, позвонить перед выдачей">${e(p.note)}</textarea></label>
        <div><button type="button" class="btn sm" data-act="note" data-id="${e(p.id)}">Сохранить примечание</button></div>
      </div></section>
      <section class="lab"><header><h3>Уведомления клиенту</h3>${p.st < 6 ? `<button type="button" class="btn sm" data-act="remind" data-id="${e(p.id)}">${ic('send')} Напомнить</button>` : ''}</header>
        ${notifs.length ? `<ul class="ntf">${notifs.map(n => `<li><b>${e(n.t)}</b><span>${e(n.b)}</span><small>${J.when(n.at)} · в кабинете · ${n.read ? '<span class="paid-ok">прочитано</span>' : 'ещё не прочитано'}</small></li>`).join('')}</ul>` : emptyBox('bell', 'Уведомлений не было', '')}
      </section>
      <section class="lab"><header><h3>История</h3><span class="note">кто, когда, что</span></header>
        <ul class="hist">${hist.map(l => `<li>${av(l.by)}<div class="t"><b>${e(J.sname(l.by))}</b> · ${e(l.txt)}</div><time>${J.when(l.at)}</time></li>`).join('') || '<li><div class="muted">Пока пусто</div></li>'}</ul>
      </section>
      <p class="note">Клиент ${e(p.client)} · ${e(c?.name || '')}${c?.phone ? ' · ' + e(c.phone) : ''} · <a href="#c-${e(p.client)}">все посылки клиента</a></p>
    </div>
  </div>`;
};

/* ----- форма с живым расчётом ----- */
const blankForm = () => ({track: '', client: '', w: '', places: 1, desc: '', batch: '', st: 0, resp: J.S.me, note: '', photos: []});
const calcHTML = () => {
  const f = ui.form, st = J.S.settings;
  const p = ui.arg ? J.P(ui.arg) : null;
  const w = parseFloat(String(f.w).replace(',', '.')) || 0;
  const rounded = J.billable(w, {...st, min: 0});
  const bill = J.billable(w);
  const tariff = p && Math.abs(w - p.w) < 1e-9 ? p.tariff : +st.tariff;
  const cost = w ? Math.round(bill * tariff * 100) / 100 : 0;
  const minOn = w && rounded < st.min;
  const c = J.C(String(f.client).trim().toUpperCase());
  return `<div class="top"><span>Расчёт стоимости</span><span>${c ? e(c.code) : ''}</span></div>
    <dl>
      <div><dt>Вес на весах</dt><dd>${w ? J.kg2(w) + ' кг' : '—'}</dd></div>
      <div><dt>Округление до ${String(st.step).replace('.', ',')} кг ${st.mode === 'up' ? 'вверх' : 'по правилам'}</dt><dd>${w ? J.kg2(rounded) + ' кг' : '—'}</dd></div>
      <div><dt>Минимальный вес ${J.kg(st.min)} кг</dt><dd class="${minOn ? '' : 'off'}">${!w ? '—' : minOn ? 'применён' : 'не нужен'}</dd></div>
      <div><dt>К оплате за вес</dt><dd>${w ? J.kg2(bill) + ' кг' : '—'}</dd></div>
      <div><dt>Тариф${p && tariff !== +st.tariff ? ' (на момент приёмки)' : ''}</dt><dd>× ${J.money(tariff)}</dd></div>
    </dl>
    <div class="sum"><b>${J.money(cost)}</b><span>≈ ${J.som(cost)}<br>курс ${String(st.rate).replace('.', ',')} сом за $1</span></div>`;
};
V.form = () => {
  const p = ui.arg ? J.P(ui.arg) : null;
  const key = ui.arg || 'new';
  if (ui.formFor !== key || !ui.form) {
    ui.form = p ? {track: p.track, client: p.client, w: String(p.w), places: p.places, desc: p.desc, batch: p.batch || '', st: p.st, resp: p.resp, note: p.note, photos: p.photos.slice()} : blankForm();
    ui.formFor = key;
  }
  const f = ui.form;
  return `
  <div class="head"><div><a href="${p ? '#p-' + e(p.id) : '#parcels'}" class="crumb">${ic('back')} ${p ? 'Посылка …' + e(J.tail(p.track)) : 'Посылки'}</a><h1>${p ? 'Изменить посылку' : 'Новая посылка'}</h1><p class="sub">Сумма считается сразу: вес × тариф. Минимальный вес и округление — из настроек.</p></div></div>
  <div class="formgrid">
    <form class="lab" id="pform" novalidate><div class="pad" style="display:grid;gap:14px">
      <div class="grid2">
        <label class="f" for="f-track">Трек-код<input class="in mono" id="f-track" value="${e(f.track)}" placeholder="YT7501234567890" required autocomplete="off" spellcheck="false"></label>
        <label class="f" for="f-client">Код клиента<input class="in" id="f-client" list="clientlist" value="${e(f.client)}" placeholder="JK-0142" required autocomplete="off"><span class="hint" id="f-cname">${cname(f.client)}</span></label>
        <label class="f" for="f-w">Вес на весах, кг<input class="in" id="f-w" type="number" min="0.01" step="0.01" inputmode="decimal" value="${e(f.w)}" required placeholder="0,00"></label>
        <label class="f" for="f-places">Мест<input class="in" id="f-places" type="number" min="1" step="1" value="${e(f.places)}"></label>
      </div>
      <label class="f" for="f-desc">Что внутри<input class="in" id="f-desc" value="${e(f.desc)}" placeholder="Кроссовки, 2 пары"></label>
      <div class="grid2">
        <label class="f" for="f-batch">Партия<select class="sel" id="f-batch"><option value="">Без партии</option>${batchOpts(f.batch)}</select></label>
        ${p ? '' : `<label class="f" for="f-st">Статус<select class="sel" id="f-st">${J.ST.map((s, i) => `<option value="${i}" ${+f.st === i ? 'selected' : ''}>${s.t}</option>`).join('')}</select></label>`}
        <label class="f" for="f-resp">Ответственный<select class="sel" id="f-resp">${staffOpts(f.resp)}</select></label>
      </div>
      <div class="f">Фото<div class="upl" id="f-photos">${photoThumbs(f.photos, 'f')}<span class="btn sm filebtn">${ic('camera')} Снять или выбрать<input type="file" id="f-file" accept="image/*" capture="environment" multiple aria-label="Добавить фото"></span><button type="button" class="btn sm ghost" data-act="demo-photo" data-for="f">Демо-фото со склада</button></div></div>
      <label class="f" for="f-note">Примечание <span class="lock">${ic('lock')} только для сотрудников</span><textarea class="in" id="f-note" placeholder="Видно только сотрудникам">${e(f.note)}</textarea></label>
      <div class="f warn" id="f-err" role="alert"></div>
      <div class="row"><button class="btn red big" type="submit">${ic('check')} ${p ? 'Сохранить' : 'Зарегистрировать'} <kbd>Ctrl+Enter</kbd></button><a class="btn ghost" href="${p ? '#p-' + e(p.id) : '#parcels'}">Отмена</a></div>
    </div></form>
    <aside class="calc" id="calc" aria-live="polite">${calcHTML()}</aside>
  </div>${clientOpts()}`;
};

/* ----- клиенты ----- */
const clientRows = () => {
  const q = ui.cq.trim().toLowerCase();
  const admin = J.isAdmin();
  return J.S.clients.filter(c => !q || c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || (c.phone || '').replace(/\s/g, '').includes(q.replace(/\s/g, ''))).map(c => {
    const ps = J.S.parcels.filter(p => p.client === c.code);
    const due = ps.filter(p => !p.paid).reduce((a, p) => a + J.cost(p), 0);
    const ready = ps.filter(p => p.st === 5).length;
    return `<tr data-go="c-${e(c.code)}"><td class="first"><span class="row" style="gap:10px;flex-wrap:nowrap"><span class="av">${e(J.initials(c.name))}</span><span><b style="font-weight:600">${e(c.name)}</b><span class="note mono" style="display:block">${e(c.code)}</span></span></span></td><td class="muted" style="white-space:nowrap"><span class="lbl">Телефон</span>${e(c.phone || '—')}</td><td class="r num"><span class="lbl">В работе</span>${ps.filter(p => p.st < 6).length}</td><td class="r"><span class="lbl">Готово к выдаче</span>${ready ? `<span class="pill y">${ready}</span>` : '<span class="muted">0</span>'}</td><td class="r num"><span class="lbl">К оплате</span>${due ? J.money(due) : '—'}</td><td class="mono"><span class="lbl">PIN</span>${admin ? e(c.pin) : '••••'}</td><td class="r"><button type="button" class="btn sm" data-act="as-client" data-code="${e(c.code)}">${ic('phone')} Кабинет</button></td></tr>`;
  }).join('');
};
V.clients = () => `
  <div class="head"><div><h1>Клиенты</h1><p class="sub">${J.S.clients.length} клиентов · вход в кабинет по коду клиента и PIN</p></div></div>
  <form class="lab" id="cform"><header><h3>Новый клиент</h3><span class="note">код и PIN выдаются автоматически</span></header>
    <div class="pad row" style="align-items:end"><label class="f" for="c-name" style="flex:2 1 220px">Имя и фамилия<input class="in" id="c-name" required autocomplete="off"></label><label class="f" for="c-phone" style="flex:1 1 170px">Телефон<input class="in" id="c-phone" inputmode="tel" placeholder="+996 555 00 00 00" autocomplete="off"></label><button class="btn red" type="submit">${ic('plus')} Добавить</button></div></form>
  <div class="tools"><div class="search">${ic('search')}<label class="sr" for="cq">Поиск клиентов</label><input class="in" id="cq" type="search" placeholder="Код, имя или телефон" value="${e(ui.cq)}" autocomplete="off"></div></div>
  <section class="lab"><div class="scroll"><table class="tbl stack"><thead><tr><th>Клиент</th><th>Телефон</th><th class="r">В работе</th><th class="r">Готово</th><th class="r">К оплате</th><th>PIN</th><th></th></tr></thead><tbody id="ctbody">${clientRows()}</tbody></table></div></section>
  <p class="note">Имена, телефоны и посылки — пример для демо.</p>`;
V.client = () => {
  const c = J.C(ui.arg);
  if (!c) return `<div class="head"><h1>Клиент не найден</h1></div><a class="btn" href="#clients">К списку клиентов</a>`;
  const ps = J.S.parcels.filter(p => p.client === c.code).sort((a, b) => J.upd(b) - J.upd(a));
  const due = ps.filter(p => !p.paid).reduce((a, p) => a + J.cost(p), 0);
  const kg = ps.filter(p => p.st < 6).reduce((a, p) => a + p.w, 0);
  return `
  <div class="head"><div><a href="#clients" class="crumb">${ic('back')} Клиенты</a><h1>${e(c.code)} · ${e(c.name)}</h1><p class="sub">${e(c.phone || 'телефон не указан')} · клиент с ${J.date(c.since)} ${new Date(c.since).getFullYear()}${J.isAdmin() ? ' · PIN ' + e(c.pin) : ''}</p></div>
    <div class="acts"><button type="button" class="btn red" data-act="as-client" data-code="${e(c.code)}">${ic('phone')} Открыть кабинет клиента</button></div></div>
  <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">
    <div class="kpi"><small>Всего посылок</small><b>${ps.length}</b></div>
    <div class="kpi"><small>В работе</small><b>${ps.filter(p => p.st < 6).length}</b><span>${J.kg(kg)} кг</span></div>
    <div class="kpi hot"><small>Готово к выдаче</small><b>${ps.filter(p => p.st === 5).length}</b></div>
    <div class="kpi"><small>К оплате</small><b>${J.money0(due)}</b><span>≈ ${J.som(due)}</span></div>
  </div>
  <section class="lab"><div class="scroll">${pTable(ps, true)}</div></section>`;
};

/* ----- сотрудники ----- */
V.staff = () => {
  const admin = J.isAdmin(), T = J.sod();
  return `
  <div class="head"><div><h1>Сотрудники</h1><p class="sub">Админ — все разделы, настройки и роли. Сотрудник — приёмка, посылки, клиенты.</p></div></div>
  <section class="lab"><div class="scroll"><table class="tbl stack"><thead><tr><th>Сотрудник</th><th>Роль</th><th>Склад</th><th class="r">Действий сегодня</th><th>Последнее действие</th><th></th></tr></thead><tbody>
  ${J.S.staff.map(s => {
    const mine = J.S.log.filter(l => l.by === s.id);
    const last = mine[0];
    return `<tr style="cursor:default"><td class="first"><span class="row" style="gap:10px;flex-wrap:nowrap">${av(s.id)}<b>${e(s.name)}</b>${s.id === J.S.me ? ' <span class="pill">вы</span>' : ''}</span></td>
      <td><span class="lbl">Роль</span>${admin ? `<label class="sr" for="role-${e(s.id)}">Роль</label><select class="sel" id="role-${e(s.id)}" data-role="${e(s.id)}" style="width:auto;min-height:36px"><option value="admin" ${s.role === 'admin' ? 'selected' : ''}>Админ</option><option value="staff" ${s.role === 'staff' ? 'selected' : ''}>Сотрудник</option></select>` : `<span class="pill">${s.role === 'admin' ? 'Админ' : 'Сотрудник'}</span>`}</td>
      <td><span class="lbl">Склад</span>${e(s.loc)}</td><td class="r num"><span class="lbl">Действий сегодня</span>${mine.filter(l => l.at >= T).length}</td>
      <td class="muted"><span class="lbl">Последнее</span>${last ? `${e(last.txt)} · ${J.ago(last.at)}` : '—'}</td>
      <td class="r">${s.id === J.S.me ? '' : `<button type="button" class="btn sm" data-act="become" data-id="${e(s.id)}">Войти как</button>`}</td></tr>`;
  }).join('')}</tbody></table></div></section>
  ${admin ? `<form class="lab" id="sform"><header><h3>Добавить сотрудника</h3></header><div class="pad row" style="align-items:end">
    <label class="f" for="s-name" style="flex:2 1 220px">Имя и фамилия<input class="in" id="s-name" required autocomplete="off"></label>
    <label class="f" for="s-role" style="flex:1 1 150px">Роль<select class="sel" id="s-role"><option value="staff">Сотрудник</option><option value="admin">Админ</option></select></label>
    <label class="f" for="s-loc" style="flex:1 1 150px">Склад<select class="sel" id="s-loc"><option>Бишкек</option><option>Гуанчжоу</option></select></label>
    <button class="btn red" type="submit">${ic('plus')} Добавить</button></div></form>` : '<p class="note">Добавлять сотрудников и менять роли может только админ.</p>'}`;
};

/* ----- журнал ----- */
const LOGT = {'': 'Все действия', st: 'Статусы', pay: 'Оплаты', photo: 'Фото', new: 'Регистрация', other: 'Прочее'};
const logList = () => {
  const f = ui.logF, q = f.q.trim().toLowerCase();
  const ls = J.S.log.filter(l => (!f.who || l.by === f.who) && (!f.a || (f.a === 'other' ? !['st', 'pay', 'photo', 'new'].includes(l.a) : l.a === f.a)) && (!q || l.txt.toLowerCase().includes(q) || (J.P(l.pid) && (J.P(l.pid).track.toLowerCase().includes(q) || J.P(l.pid).client.toLowerCase().includes(q))))).slice(0, 250);
  if (!ls.length) return emptyBox('log', 'Нет записей', 'Измените поиск или фильтр.');
  let out = '', day = null;
  for (const l of ls) {
    const d = J.sod(l.at);
    if (d !== day) { if (day !== null) out += '</ul>'; day = d; out += `<div class="day">${d === J.sod() ? 'Сегодня' : d === J.sod() - DAY ? 'Вчера' : J.date(d)}</div><ul class="hist">`; }
    out += `<li>${av(l.by)}<div class="t"><b>${e(J.sname(l.by))}</b> · ${e(l.txt)} ${pLink(J.P(l.pid))}</div><time>${J.time(l.at)}</time></li>`;
  }
  return out + '</ul>';
};
V.log = () => `
  <div class="head"><div><h1>Журнал действий</h1><p class="sub">Каждое изменение: кто, когда и что сделал. Удалить запись нельзя.</p></div></div>
  <div class="tools">
    <div class="search">${ic('search')}<label class="sr" for="lq">Поиск в журнале</label><input class="in" id="lq" type="search" placeholder="Трек, код клиента или текст" value="${e(ui.logF.q)}" autocomplete="off"></div>
    <label class="sr" for="lwho">Сотрудник</label><select class="sel" id="lwho" style="width:auto"><option value="">Все сотрудники</option>${J.S.staff.map(s => `<option value="${e(s.id)}" ${ui.logF.who === s.id ? 'selected' : ''}>${e(s.name)}</option>`).join('')}</select>
    <label class="sr" for="la">Тип</label><select class="sel" id="la" style="width:auto">${Object.entries(LOGT).map(([k, t]) => `<option value="${k}" ${ui.logF.a === k ? 'selected' : ''}>${t}</option>`).join('')}</select>
  </div>
  <section class="lab" id="logbox">${logList()}</section>`;

/* ----- уведомления ----- */
V.notifs = () => {
  const ns = J.S.notifs, T = J.sod();
  const todayN = ns.filter(n => n.at >= T).length, unread = ns.filter(n => !n.read).length;
  const on = J.S.settings.notify.map(i => J.ST[i].s).join(', ');
  return `
  <div class="head"><div><h1>Уведомления клиентам</h1><p class="sub">Приходят в кабинет клиента сразу после смены статуса. В демо канал один — кабинет; WhatsApp и SMS можно подключить следующим этапом.</p></div></div>
  <div class="kpis" style="grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">
    <div class="kpi"><small>Отправлено сегодня</small><b>${todayN}</b></div>
    <div class="kpi"><small>Ещё не прочитаны</small><b>${unread}</b></div>
    <a class="kpi" href="#settings"><small>Отправляем при статусах</small><span style="font-size:14px;color:var(--ink);margin-top:4px">${e(on)}</span><span>изменить в настройках</span></a>
  </div>
  <section class="lab"><div class="scroll"><table class="tbl stack"><thead><tr><th>Уведомление</th><th>Клиент</th><th>Посылка</th><th>Когда</th><th>Прочитано</th></tr></thead><tbody>
  ${ns.slice(0, 150).map(n => { const p = J.P(n.pids[0]); return `<tr ${p ? `data-open="${e(p.id)}"` : ''}><td class="first" style="text-align:left"><span style="text-align:left"><b>${e(n.t)}</b><span class="note" style="display:block">${e(n.b)}</span></span></td><td class="mono"><span class="lbl">Клиент</span>${e(n.client)}</td><td><span class="lbl">Посылка</span>${p ? trackHTML(p.track) : '—'}${n.pids.length > 1 ? ` <span class="note">+${n.pids.length - 1}</span>` : ''}</td><td class="muted" style="white-space:nowrap"><span class="lbl">Когда</span>${J.when(n.at)}</td><td><span class="lbl">Статус</span>${n.read ? '<span class="pill ok">прочитано</span>' : '<span class="pill">не прочитано</span>'}</td></tr>`; }).join('')}
  </tbody></table></div></section>`;
};

/* ----- настройки ----- */
V.settings = () => {
  const s = J.S.settings, admin = J.isAdmin(), dis = admin ? '' : 'disabled';
  const ex = 1.23, exb = J.billable(ex);
  return `
  <div class="head"><div><h1>Настройки</h1><p class="sub">${admin ? 'Изменения сохраняются сразу, их можно отменить во всплывашке.' : 'Изменять настройки может только админ. Переключитесь на админа внизу меню.'}</p></div></div>
  <div class="grid2">
    <section class="lab"><header><h3>Тариф и расчёт</h3></header><div class="pad" style="display:grid;gap:14px">
      <div class="grid2">
        <label class="f" for="s-tariff">Тариф, $ за кг<input class="in" id="s-tariff" data-set="tariff" type="number" step="0.05" min="0" value="${s.tariff}" ${dis}></label>
        <label class="f" for="s-min">Минимальный вес, кг<input class="in" id="s-min" data-set="min" type="number" step="0.1" min="0" value="${s.min}" ${dis}></label>
        <label class="f" for="s-step">Округлять вес до<select class="sel" id="s-step" data-set="step" ${dis}>${[[.01, '0,01 кг (почти без округления)'], [.1, '0,1 кг'], [.5, '0,5 кг'], [1, '1 кг']].map(([v, t]) => `<option value="${v}" ${+s.step === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
        <label class="f" for="s-mode">Как округлять<select class="sel" id="s-mode" data-set="mode" ${dis}><option value="up" ${s.mode === 'up' ? 'selected' : ''}>всегда вверх</option><option value="round" ${s.mode !== 'up' ? 'selected' : ''}>по правилам математики</option></select></label>
        <label class="f" for="s-rate">Курс, сом за $1<input class="in" id="s-rate" data-set="rate" type="number" step="0.1" min="1" value="${s.rate}" ${dis}><span class="hint">для подсказки «≈ сом»</span></label>
        <label class="f" for="s-days">Срок в пути по умолчанию, дней<input class="in" id="s-days" data-set="days" type="number" step="1" min="1" max="60" value="${s.days}" ${dis}><span class="hint">для новых партий и схемы</span></label>
      </div>
      <p class="note">Пример: ${J.kg2(ex)} кг → к оплате ${J.kg2(exb)} кг × ${J.money(s.tariff)} = <b>${J.money(exb * s.tariff)}</b>. Новый тариф применяется к новым посылкам; у принятых остаётся тариф на момент приёмки.</p>
    </div></section>
    <section class="lab"><header><h3>Уведомлять клиента, когда статус…</h3></header><div class="pad" style="display:grid;gap:0;padding-block:6px 14px">
      ${J.ST.map((st, i) => `<label class="chk sw" for="s-n${i}"><span><i class="dot s${i}"></i>${st.t}</span><input type="checkbox" id="s-n${i}" data-notify="${i}" ${s.notify.includes(i) ? 'checked' : ''} ${dis}></label>`).join('')}
      <p class="note" style="margin-top:8px">Уведомление приходит в кабинет клиента сразу после смены статуса.</p>
    </div></section>
  </div>
  <section class="lab"><header><h3>Демо</h3></header><div class="pad row" style="justify-content:space-between"><p>Вернуть исходные посылки, клиентов, журнал и настройки. Данные хранятся только в этом браузере.</p><button type="button" class="btn" data-act="reset" ${dis}>${ic('undo')} Сбросить демо</button></div></section>`;
};

/* ---------- отрисовка ---------- */
const TITLES = {dashboard: 'Сводка', intake: 'Приёмка', parcels: 'Посылки', parcel: 'Посылка', form: 'Посылка', clients: 'Клиенты', client: 'Клиент', staff: 'Сотрудники', log: 'Журнал', notifs: 'Уведомления', settings: 'Настройки'};
const NAVV = {dashboard: 'dashboard', intake: 'intake', parcels: 'parcels', parcel: 'parcels', form: 'parcels', clients: 'clients', client: 'clients', staff: 'staff', log: 'log', notifs: 'notifs', settings: 'settings'};
const navCounts = () => {
  const ps = J.S.parcels, T = J.sod();
  const set = (id, n, y) => { const el = document.getElementById(id); if (el) { el.textContent = n || ''; el.hidden = !n; el.classList.toggle('y', !!y); } };
  set('nc-parcels', ps.filter(p => p.st === 5).length, true);
  set('nc-intake', ps.filter(p => p.st === 3).length);
  set('nc-notifs', J.S.notifs.filter(n => n.at >= T).length);
  set('nc-clients', 0);
  set('tc-parcels', ps.filter(p => p.st === 5).length, true);
  const me = J.me();
  const whoH = `<span class="av">${e(J.initials(me.name))}</span><div>${e(me.name)}<small>${me.role === 'admin' ? 'Админ' : 'Сотрудник'} · ${e(me.loc)}</small></div>`;
  const optH = J.S.staff.map(s => `<option value="${e(s.id)}" ${s.id === me.id ? 'selected' : ''}>${e(s.name)} — ${s.role === 'admin' ? 'админ' : 'сотрудник'}</option>`).join('');
  for (const id of ['mewho', 'sheetwho']) { const el = document.getElementById(id); if (el) el.innerHTML = whoH; }
  for (const id of ['mesel', 'mesel2']) { const el = document.getElementById(id); if (el) el.innerHTML = optH; }
  guideBox();
};
const render = (nav) => {
  if (ui.solo) return;
  const act = document.activeElement;
  const fid = !nav && act && act.id && main.contains(act) ? act.id : null;
  let sel = null;
  try { if (fid && 'selectionStart' in act && act.selectionStart != null) sel = [act.selectionStart, act.selectionEnd]; } catch (x) {}
  const sy = scrollY;
  main.innerHTML = (V[ui.view] || V.dashboard)();
  document.querySelectorAll('a[data-v]').forEach(a => a.setAttribute('aria-current', a.dataset.v === NAVV[ui.view] ? 'page' : 'false'));
  document.title = (TITLES[ui.view] ? TITLES[ui.view] + ' · ' : '') + 'Учёт посылок карго';
  navCounts();
  if (ui.view === 'dashboard') drawRoute();
  if (ui.view === 'parcel') bindGallery();
  if (nav) {
    scrollTo(0, 0);
    if (ui.view === 'intake') $('#scan')?.focus();
  } else {
    scrollTo(0, sy);
    if (fid) { const el = document.getElementById(fid); if (el) { el.focus({preventScroll: true}); try { if (sel) el.setSelectionRange(sel[0], sel[1]); } catch (x) {} } }
  }
  ui.stamp = null;
};

/* галерея: прокрутка, стрелки, миниатюры */
const bindGallery = () => {
  const tr = $('#galtr');
  if (!tr) return;
  const p = J.P(ui.arg);
  const upd = () => {
    const i = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
    document.querySelectorAll('.thumbs [data-act=galgo]').forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    const cap = $('#galcap');
    if (cap && p) cap.innerHTML = capPhoto(p, i);
  };
  tr.addEventListener('scroll', () => { clearTimeout(tr._t); tr._t = setTimeout(upd, 60); }, {passive: true});
  tr.closest('.gal').addEventListener('keydown', ev => { if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') { ev.preventDefault(); galMove(ev.key === 'ArrowLeft' ? -1 : 1); } });
};
const galMove = (d, abs) => {
  const tr = $('#galtr');
  if (!tr) return;
  const n = tr.children.length;
  const cur = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
  const i = abs != null ? abs : (cur + d + n) % n;
  tr.scrollTo({left: i * tr.clientWidth, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
};

/* ---------- маршрутизация по #имени ---------- */
const route = () => {
  const h = decodeURIComponent(location.hash.slice(1)) || window.J_START || 'dashboard';
  if (h === 'cabinet') { enterSolo(); return; }
  if (ui.solo) leaveSolo();
  let v = h, arg = null;
  const m = h.match(/^(p|edit|c)-(.+)$/);
  if (m) { v = {p: 'parcel', edit: 'form', c: 'client'}[m[1]]; arg = m[2]; }
  if (h === 'new') { v = 'form'; arg = null; }
  if (!V[v]) v = 'dashboard';
  if (v === 'form' && ui.formFor !== (arg || 'new')) ui.form = null;
  if (v === 'dashboard' && ui.view !== 'dashboard') ui.animRoute = true;
  ui.view = v; ui.arg = arg;
  if (v === 'parcel' && J.P(arg) && $('#follow')?.checked) phoneFollow(J.P(arg).client);
  if (v === 'client' && J.C(arg) && $('#follow')?.checked) phoneFollow(arg);
  render(true);
};
const go = h => { if (location.hash.slice(1) === h) route(); else location.hash = h; };

/* ---------- телефон клиента ---------- */
const phoneEl = $('#phone');
const phoneCol = $('#phonecol');
let phoneCab, soloCab;
const buzz = () => {
  phoneEl.classList.remove('buzz'); void phoneEl.offsetWidth; phoneEl.classList.add('buzz');
  const f = $('#phonefoot'); if (f) { f.classList.remove('flash'); void f.offsetWidth; f.classList.add('flash'); }
};
const phoneSelect = () => {
  const s = $('#phoneclient');
  if (!s) return;
  s.innerHTML = `<option value="">Клиент не вошёл</option>` + J.S.clients.map(c => `<option value="${e(c.code)}" ${phoneCab.code === c.code ? 'selected' : ''}>${e(c.code)} · ${e(c.name)}</option>`).join('');
};
const phoneFollow = code => { if (phoneCab.code !== code) phoneCab.login(code, {hello: true}); };
const phoneVisible = () => getComputedStyle(phoneCol).display !== 'none';
const openPhone = () => { phoneCol.classList.add('open'); $('#phoneclose').hidden = false; };
const closePhone = () => { phoneCol.classList.remove('open'); $('#phoneclose').hidden = true; };
const peek = n => {
  const el = $('#peek');
  el.innerHTML = `<span class="ap">ЖҮК</span><span><b>${e(n.t)}</b><small>${e(n.client)} · ${e(n.b)}</small></span>`;
  el.classList.add('on');
  const fab = $('#phonefab em');
  if (fab) { fab.hidden = false; fab.textContent = String(J.S.notifs.filter(x => x.client === phoneCab.code && !x.read).length || 1); }
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('on'), 5000);
};

/* ---------- реакция на изменения ---------- */
const onChange = (before, meta) => {
  let old = null;
  try { old = JSON.parse(before); } catch (x) {}
  const oldIds = new Set((old?.notifs || []).map(n => n.id));
  const fresh = J.S.notifs.filter(n => !oldIds.has(n.id) && Date.now() - n.at < 6e4);
  const newIds = new Set(J.S.notifs.map(n => n.id));
  const gone = (old?.notifs || []).filter(n => !newIds.has(n.id)).map(n => n.id);
  if (meta?.undo) guideDone('undo');
  else if (old && !meta?.remote && !meta?.quiet) { const was = new Map(old.parcels.map(p => [p.id, p.st])); if (J.S.parcels.some(p => p.st === 5 && was.get(p.id) !== 5)) guideDone('ready'); }
  render(false);
  phoneSelect();
  if (phoneCab.code && !J.C(phoneCab.code)) phoneCab.logout(); else phoneCab.render();
  if (ui.solo && soloCab) soloCab.render();
  if (gone.length) { phoneCab.hidePush(gone); soloCab?.hidePush(gone); }
  if (fresh.length && !meta?.quiet && !ui.solo && !window.J_NOPHONE) {
    let n = fresh.find(x => x.client === phoneCab.code);
    if (!n && $('#follow')?.checked) { n = fresh[0]; phoneFollow(n.client); }
    if (n) { phoneCab.push(n); if (!phoneVisible()) peek(n); }
  }
  if (ui.solo && soloCab && fresh.length) { const n = fresh.find(x => x.client === soloCab.code); if (n) soloCab.push(n); }
  if (!meta?.quiet && !meta?.remote) J.syncOut(before);
};
J.on(onChange);

/* ---------- всплывашка и диалог ---------- */
const toastEl = $('#toast');
J.toast = (label, sub, undo) => {
  toastEl.innerHTML = `${undo ? `<span class="ok">${ic('check')}</span>` : ''}<div class="tx">${e(label)}${sub ? `<small>${e(sub)}</small>` : ''}</div>${undo && J.canUndo() ? `<button type="button" data-act="undo">${ic('undo')} Отменить <kbd style="border-color:#17120d">Ctrl+Z</kbd></button>` : ''}<button type="button" class="x" data-act="toast-x" aria-label="Закрыть">${ic('x')}</button>`;
  toastEl.classList.add('on');
  clearTimeout(toastEl._t);
  toastEl._t = setTimeout(() => toastEl.classList.remove('on'), undo ? 8000 : 4500);
};
const dlg = $('#dlg');
const confirmBox = (title, text, ok) => new Promise(res => {
  dlg.innerHTML = `<div role="dialog" aria-modal="true" aria-labelledby="dlgt"><h2 id="dlgt">${e(title)}</h2><p>${e(text)}</p><div class="acts"><button type="button" class="btn ghost" id="dlg-no">Отмена</button><button type="button" class="btn red" id="dlg-ok">${e(ok)}</button></div></div>`;
  dlg.hidden = false;
  const done = v => { dlg.hidden = true; dlg.innerHTML = ''; res(v); };
  $('#dlg-ok').onclick = () => done(true);
  $('#dlg-no').onclick = () => done(false);
  dlg.onclick = ev => { if (ev.target === dlg) done(false); };
  $('#dlg-ok').focus();
});

/* ---------- фото ---------- */
const readImg = file => new Promise((res, rej) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const k = Math.min(1, 1100 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    res(c.toDataURL('image/jpeg', .8));
  };
  img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
  img.src = url;
});
const takeFiles = async files => {
  const out = [];
  for (const f of files) {
    try { const src = await readImg(f); const id = 'u' + J.uid(); J.B[id] = src; out.push({id, at: Date.now(), by: J.S.me}); }
    catch (x) { J.toast('Не удалось прочитать фото', 'Подойдут JPEG, PNG или WebP', false); }
  }
  return out;
};
const demoPhotos = () => { const seed = Math.floor(Math.random() * 1e6), kind = Math.random() < .7 ? 'box' : 'bag', at = Date.now(); return [{id: 'g' + J.uid(), g: 1, seed, kind, n: 0, at, by: J.S.me}, {id: 'g' + J.uid() + 'b', g: 1, seed, kind, n: 1, at, by: J.S.me}]; };

/* ---------- приёмка: поиск и демо-сканер ---------- */
const doScan = q => {
  q = q.trim();
  ui.intake.q = q;
  if (!q) { ui.intake.res = null; }
  else {
    const found = findTrack(q);
    if (found.length === 1) ui.intake.res = {type: 'one', id: found[0].id};
    else if (found.length > 1) ui.intake.res = {type: 'many', ids: found.map(p => p.id), q};
    else if (q.replace(/\s/g, '').length >= 8) { ui.intake.res = {type: 'none', q: q.toUpperCase().replace(/\s/g, '')}; ui.qf = null; }
    else ui.intake.res = {type: 'short', q};
  }
  if (ui.intake.res?.type === 'one' && $('#follow')?.checked) phoneFollow(J.P(ui.intake.res.id).client);
  render(false);
  if (ui.intake.res?.type === 'none') $('#qf-client')?.focus();
};
let typing = null;
const typeInto = (txt) => {
  const inp = $('#scan');
  if (!inp) return;
  clearInterval(typing);
  inp.value = ''; inp.focus();
  let i = 0;
  typing = setInterval(() => {
    inp.value += txt[i++];
    if (i >= txt.length) { clearInterval(typing); setTimeout(() => doScan(inp.value), 140); }
  }, 28);
};
const accept = id => {
  const p = J.P(id);
  if (!p || p.st >= 4) return;
  if (J.setStatus([id], 4, 'приёмка по скану')) {
    ui.intake.recent = [id, ...ui.intake.recent.filter(x => x !== id)].slice(0, 12);
    ui.intake.res = {type: 'done', id};
    guideDone('scan');
    ui.intake.q = '';
    render(false);
    const s = $('#scan'); if (s) { s.value = ''; s.focus(); }
  }
};

/* ---------- поиск Ctrl+K: посылки, клиенты, партии, действия ---------- */
const cmdkEl = $('#cmdk');
const pal = {q: '', i: 0, items: []};
const hl = (txt, q) => {
  txt = String(txt ?? '');
  if (!q) return e(txt);
  const i = txt.toLowerCase().indexOf(q.toLowerCase());
  return i < 0 ? e(txt) : e(txt.slice(0, i)) + '<mark>' + e(txt.slice(i, i + q.length)) + '</mark>' + e(txt.slice(i + q.length));
};
const ACTIONS = [
  {t: 'Приёмка в Бишкеке', s: 'Сканер штрихкодов', icon: 'scan', k: 'S', run: () => go('intake')},
  {t: 'Новая посылка', s: 'Регистрация с расчётом стоимости', icon: 'plus', k: 'N', run: () => { ui.form = null; go('new'); }},
  {t: 'Готовы к выдаче', s: 'Посылки, которые ждут клиентов', icon: 'box', run: () => { ui.stF = 's5'; ui.bF = ''; ui.q = ''; ui.sel.clear(); go('parcels'); }},
  {t: 'Не оплачено', s: 'Все неоплаченные посылки', icon: 'cash', run: () => { ui.stF = 'unpaid'; ui.bF = ''; ui.q = ''; ui.sel.clear(); go('parcels'); }},
  {t: 'Новый клиент', s: 'Код и PIN выдаются автоматически', icon: 'users', run: () => { go('clients'); setTimeout(() => $('#c-name')?.focus(), 80); }},
  {t: 'Журнал действий', s: 'Кто, когда и что сделал', icon: 'log', run: () => go('log')},
  {t: 'Тариф и настройки', s: 'Цена за кг, минимальный вес, округление', icon: 'sliders', run: () => go('settings')},
  {t: 'Сценарий показа', s: '6 шагов, чтобы показать систему', icon: 'play', run: () => openGuide()},
];
const palItems = q => {
  const ql = q.trim().toLowerCase(), qq = ql.replace(/\s+/g, '');
  const out = [];
  if (ql) {
    J.S.parcels.filter(p => { const c = J.C(p.client), b = J.Bt(p.batch); return p.track.toLowerCase().includes(qq) || p.client.toLowerCase().includes(ql) || (c && c.name.toLowerCase().includes(ql)) || p.desc.toLowerCase().includes(ql) || (b && J.bcode(b).toLowerCase().includes(qq)); })
      .sort((a, b) => (b.track.toLowerCase().endsWith(qq) - a.track.toLowerCase().endsWith(qq)) || J.upd(b) - J.upd(a)).slice(0, 7)
      .forEach(p => out.push({g: 'Посылки', kind: 'p', id: p.id}));
    J.S.clients.filter(c => c.code.toLowerCase().includes(ql) || c.name.toLowerCase().includes(ql) || (c.phone || '').replace(/\s/g, '').includes(qq)).slice(0, 4).forEach(c => out.push({g: 'Клиенты', kind: 'c', id: c.code}));
    J.S.batches.filter(b => J.bcode(b).toLowerCase().includes(qq)).slice(0, 3).forEach(b => out.push({g: 'Партии', kind: 'b', id: b.id}));
  } else J.S.parcels.slice().sort((a, b) => J.upd(b) - J.upd(a)).slice(0, 4).forEach(p => out.push({g: 'Недавние посылки', kind: 'p', id: p.id}));
  ACTIONS.filter(a => !ql || a.t.toLowerCase().includes(ql) || (a.s || '').toLowerCase().includes(ql)).forEach(a => out.push({g: 'Действия', kind: 'a', a}));
  return out;
};
const palRow = (it, i, q) => {
  let ii, t, sub, r = '';
  if (it.kind === 'p') { const p = J.P(it.id), c = J.C(p.client); ii = p.photos.length ? J.photoHTML(p, p.photos[0]) : ic('box'); t = `<span class="mono">${hl(p.track, q.replace(/\s/g, ''))}</span>`; sub = `${hl(p.client, q)} · ${hl(c?.name || '', q)} · ${hl(p.desc, q)}`; r = stPill(p.st); }
  else if (it.kind === 'c') { const c = J.C(it.id), n = J.S.parcels.filter(p => p.client === c.code && p.st < 6).length; ii = e(J.initials(c.name)); t = hl(c.name, q); sub = `<span class="mono">${hl(c.code, q)}</span> · ${e(c.phone || '')}`; r = `<span class="note">${n} в работе</span>`; }
  else if (it.kind === 'b') { const b = J.batchView(J.Bt(it.id)); ii = ic('truck'); t = hl(b.code, q); sub = `${b.n} ${J.plural(b.n, 'посылка', 'посылки', 'посылок')} · отправлена ${J.date(b.sent)}`; r = b.late ? '<span class="pill bad">опаздывает</span>' : b.moving ? '<span class="st s2">в пути</span>' : ''; }
  else { ii = ic(it.a.icon); t = hl(it.a.t, q); sub = e(it.a.s || ''); r = it.a.k ? `<kbd>${it.a.k}</kbd>` : ''; }
  return `<button type="button" class="it" role="option" id="pal-${i}" data-pi="${i}" aria-selected="${i === pal.i}" tabindex="-1"><span class="ii">${ii}</span><span><b>${t}</b>${sub ? `<small>${sub}</small>` : ''}</span>${r}</button>`;
};
const palSel = () => {
  document.querySelectorAll('#palres [data-pi]').forEach(b => b.setAttribute('aria-selected', String(+b.dataset.pi === pal.i)));
  $('#palq')?.setAttribute('aria-activedescendant', 'pal-' + pal.i);
  $('#pal-' + pal.i)?.scrollIntoView({block: 'nearest'});
};
const palRender = () => {
  const q = pal.q.trim();
  pal.items = palItems(q);
  let html = '', g = null;
  pal.items.forEach((it, i) => { if (it.g !== g) { g = it.g; html += `<div class="grp">${g}</div>`; } html += palRow(it, i, q); });
  const box = $('#palres');
  if (box) box.innerHTML = html || `<div class="none">По «${e(q)}» ничего не нашлось.<br>Попробуйте 4 последние цифры трек-кода или код клиента.</div>`;
  palSel();
};
const openPal = () => {
  if (ui.solo) return;
  $('#sheet').hidden = true;
  pal.q = ''; pal.i = 0;
  cmdkEl.innerHTML = `<div class="box" role="dialog" aria-modal="true" aria-label="Поиск"><div class="q">${ic('search')}<input id="palq" placeholder="Трек (хватит 4 последних цифр), клиент, партия или действие" autocomplete="off" spellcheck="false" role="combobox" aria-controls="palres" aria-expanded="true" aria-autocomplete="list"><kbd>Esc</kbd></div><div class="res" id="palres" role="listbox" aria-label="Результаты"></div><div class="foot"><span><kbd>↑</kbd><kbd>↓</kbd>выбрать</span><span><kbd>Enter</kbd>открыть</span><span><kbd>Esc</kbd>закрыть</span></div></div>`;
  cmdkEl.hidden = false;
  palRender();
  $('#palq').focus();
};
const closePal = () => { cmdkEl.hidden = true; cmdkEl.innerHTML = ''; };
const palGo = i => {
  const it = pal.items[i];
  if (!it) return;
  closePal();
  if (it.kind === 'p') { guideDone('search'); go('p-' + it.id); }
  else if (it.kind === 'c') go('c-' + it.id);
  else if (it.kind === 'b') { ui.bF = it.id; ui.stF = 'all'; ui.q = ''; ui.sel.clear(); go('parcels'); }
  else it.a.run();
};

/* ---------- сценарий показа: шаги отмечаются сами ---------- */
const GKEY = 'jk-guide-v1';
const GSTEPS = [
  {k: 'scan', t: 'Примите посылку сканером', s: 'Приёмка → «Демо: посылка из партии» → «Принять на склад». Клиенту сразу придёт уведомление.'},
  {k: 'ready', t: 'Отметьте «Готово к выдаче»', s: 'Одна кнопка — и клиент видит жёлтый баннер с суммой к оплате.'},
  {k: 'client', t: 'Посмотрите глазами клиента', s: 'Без имён сотрудников и внутренних заметок.'},
  {k: 'batch', t: 'Отметьте прибытие целой партии', s: 'Все посылки партии разом — каждому клиенту своё уведомление.'},
  {k: 'search', t: 'Найдите посылку за секунду', s: 'Ctrl+K и 4 последние цифры трек-кода.'},
  {k: 'undo', t: 'Отмените ошибку', s: '«Отменить» во всплывашке или Ctrl+Z — уведомление клиенту тоже отзовётся.'},
];
let gdone = {};
try { gdone = JSON.parse(localStorage.getItem(GKEY) || '{}') || {}; } catch (x) { gdone = {}; }
const guideEl = $('#guide');
const gN = () => GSTEPS.filter(x => gdone[x.k]).length;
const guideBox = () => {
  const el = $('#guidebox');
  if (!el) return;
  const n = gN();
  el.innerHTML = `<span class="gt">${ic('play')}<span>${n === GSTEPS.length ? 'Всё показано' : 'Сценарий показа'}</span><small>${n} из ${GSTEPS.length}</small></span><span class="gbar"><i style="width:${n / GSTEPS.length * 100}%"></i></span>`;
};
const guideRender = () => {
  const n = gN(), all = n === GSTEPS.length;
  guideEl.innerHTML = `<header><div><h3>${all ? 'Всё показано' : 'Сценарий показа'}</h3><p>${all ? 'Можно пройти ещё раз — для следующего гостя.' : 'Шесть шагов, чтобы за пару минут показать систему. Шаги отмечаются сами.'}</p></div><button type="button" class="btn ghost sm" data-act="guide-x" aria-label="Закрыть">${ic('x')}</button></header>
  <span class="gbar"><i style="width:${n / GSTEPS.length * 100}%"></i></span>
  <ol>${GSTEPS.map((x, i) => `<li class="${gdone[x.k] ? 'ok' : ''}"><span class="n">${gdone[x.k] ? ic('check') : i + 1}</span><div><b>${x.t}</b><small>${x.s}</small></div><button type="button" class="btn sm ${gdone[x.k] ? 'ghost' : ''}" data-act="guide-go" data-k="${x.k}">${gdone[x.k] ? 'Ещё раз' : 'Показать'}</button></li>`).join('')}</ol>
  <div class="gfoot"><span>${n} из ${GSTEPS.length} готово</span><button type="button" class="btn ghost sm" data-act="guide-reset">Начать заново</button></div>`;
};
const openGuide = () => { closePal(); $('#sheet').hidden = true; guideRender(); guideEl.hidden = false; };
const closeGuide = () => { guideEl.hidden = true; };
const guideDone = k => {
  if (gdone[k]) return;
  gdone[k] = Date.now();
  try { localStorage.setItem(GKEY, JSON.stringify(gdone)); } catch (x) {}
  guideBox();
  if (!guideEl.hidden) guideRender();
};
const pulse = sel => setTimeout(() => {
  const el = document.querySelector(sel);
  if (!el) return;
  el.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
  setTimeout(() => el.classList.remove('pulse'), 3600);
}, 300);
const demoParcel = (a, b) => J.S.parcels.find(p => p.client === 'JK-0142' && p.st >= a && p.st <= b) || J.S.parcels.find(p => p.st >= a && p.st <= b);
const guideGo = k => {
  if (innerWidth <= 900) closeGuide();
  if (k === 'scan') { go('intake'); pulse('[data-act=demo-scan]'); }
  else if (k === 'ready') {
    const p = demoParcel(4, 4) || demoParcel(3, 3) || demoParcel(1, 2);
    if (!p) { J.toast('Нет посылок для этого шага', 'Сбросьте демо в настройках', false); return; }
    go('p-' + p.id); pulse('[data-act=next]');
    if (p.st < 4) J.toast('Нажимайте «Следующий статус»', 'пока не дойдёт до «Готово к выдаче»', false);
  } else if (k === 'client') { const p = demoParcel(4, 5) || demoParcel(0, 6); if (p) { go('p-' + p.id); pulse('[data-act=as-client]'); } }
  else if (k === 'batch') {
    const bv = J.S.batches.map(J.batchView).filter(b => b.moving > 0);
    if (bv.some(b => b.late > 0 || b.f >= 1)) { go('dashboard'); pulse('.att [data-act=batch-st]'); }
    else if (bv.length) { ui.bF = bv[0].id; ui.stF = 'all'; ui.q = ''; ui.sel.clear(); go('parcels'); pulse('.bulk.inline [data-act=batch-st]'); }
    else J.toast('Сейчас нет партий в пути', 'Сбросьте демо в настройках', false);
  } else if (k === 'search') openPal();
  else if (k === 'undo') {
    if (J.canUndo()) { J.toast('Последнее действие можно отменить', 'Нажмите «Отменить» или Ctrl+Z', true); pulse('#toast [data-act=undo]'); }
    else J.toast('Сначала сделайте любое действие', 'Например, смените статус — потом нажмите «Отменить» или Ctrl+Z', false);
  }
};

/* ---------- события ---------- */
document.addEventListener('click', async ev => {
  const t = ev.target;
  if (t.closest('#phonescreen') || t.closest('#solo .cab')) return;
  const sheet = $('#sheet');
  if (!sheet.hidden && (t === sheet || t.closest('#sheet a'))) { sheet.hidden = true; if (t === sheet) return; }
  if (!cmdkEl.hidden) { const it = t.closest('[data-pi]'); if (it) palGo(+it.dataset.pi); else if (t === cmdkEl) closePal(); return; }
  const a = t.closest('[data-act]');
  if (a) {
    const act = a.dataset.act, id = a.dataset.id;
    ev.preventDefault();
    ev.stopPropagation();
    if (act === 'undo') { J.undo(); return; }
    if (act === 'cmdk') { openPal(); return; }
    if (act === 'guide') { guideEl.hidden ? openGuide() : closeGuide(); return; }
    if (act === 'guide-x') { closeGuide(); return; }
    if (act === 'guide-go') { guideGo(a.dataset.k); return; }
    if (act === 'guide-reset') { gdone = {}; try { localStorage.removeItem(GKEY); } catch (x) {} guideRender(); guideBox(); return; }
    if (act === 'more') { $('#sheet').hidden = false; return; }
    if (act === 'clear-f') { ui.q = ''; ui.stF = 'all'; ui.bF = ''; ui.sel.clear(); if (ui.view === 'parcels') render(false); return; }
    if (act === 'toast-x') { toastEl.classList.remove('on'); return; }
    if (act === 'next') { const p = J.P(id); if (p && p.st < 6) { ui.stamp = id; J.setStatus([id], p.st + 1); } return; }
    if (act === 'st') { ui.stamp = id; J.setStatus([id], +a.dataset.st); if (ui.view === 'intake') { ui.intake.res = {type: 'one', id}; render(false); } return; }
    if (act === 'accept') { accept(id); return; }
    if (act === 'pick') { ui.intake.res = {type: 'one', id}; if ($('#follow')?.checked) phoneFollow(J.P(id).client); render(false); return; }
    if (act === 'pay') { J.pay(id, a.dataset.m); return; }
    if (act === 'unpay') { J.unpay(id); return; }
    if (act === 'note') { J.setNote(id, $('#note').value.trim()); return; }
    if (act === 'remind') { if ($('#follow')?.checked) phoneFollow(J.P(id).client); J.remind(id); return; }
    if (act === 'as-client') {
      const code = a.dataset.code || J.P(id)?.client;
      guideDone('client');
      if (window.J_NOPHONE) {
        const url = window.J_MOBILE_URL || 'мобильной версии';
        if (!J.remote) { J.toast('Откройте мобильную версию', url, false); return; }
        J.remote.cmd({code, pid: id || ''}).then(n => J.toast(n ? `Мобильная версия: ${code}` : 'Мобильная версия не открыта', n ? (id ? 'Открыта карточка посылки глазами клиента' : 'Открыт кабинет клиента') : 'Откройте ' + url + ' — и нажмите ещё раз', false));
        return;
      }
      phoneCab.login(code, {hello: true});
      if (id) phoneCab.open(id);
      if (!phoneVisible()) openPhone(); else buzz();
      return;
    }
    if (act === 'gal') { galMove(+a.dataset.d); return; }
    if (act === 'galgo') { galMove(0, +a.dataset.i); return; }
    if (act === 'stf') { ui.stF = a.dataset.f === ui.stF && FLAB[ui.stF] ? 'all' : a.dataset.f; refreshParcels(); return; }
    if (act === 'sort') { const k = a.dataset.k; if (ui.sort === k) ui.dir *= -1; else { ui.sort = k; ui.dir = k === 'upd' || k === 'w' || k === 'cost' ? -1 : 1; } refreshParcels(); return; }
    if (act === 'bulk') {
      const st = +$('#bulkst').value, ids = [...ui.sel];
      if (J.setStatus(ids, st, 'массово')) { ui.sel.clear(); refreshParcels(); guideDone('batch'); }
      return;
    }
    if (act === 'bulk-clear') { ui.sel.clear(); refreshParcels(); return; }
    if (act === 'sel-batch') { J.S.parcels.filter(p => p.batch === ui.bF).forEach(p => ui.sel.add(p.id)); refreshParcels(); return; }
    if (act === 'batch-st') {
      const bid = a.dataset.b, st = +a.dataset.st;
      const ids = J.S.parcels.filter(p => p.batch === bid && p.st < st).map(p => p.id);
      if (J.setStatus(ids, st, 'вся партия ' + J.bcode(J.Bt(bid)))) guideDone('batch');
      return;
    }
    if (act === 'demo-scan') {
      const ps = J.S.parcels;
      const p = ps.find(p => p.client === phoneCab.code && p.st >= 1 && p.st <= 3) || ps.find(p => p.client === 'JK-0142' && p.st >= 1 && p.st <= 3) || ps.find(p => p.st === 3) || ps.find(p => p.st === 2) || ps.find(p => p.st === 1);
      if (p) typeInto(p.track); else J.toast('Нет посылок в пути', 'Все уже приняты — сбросьте демо в настройках', false);
      return;
    }
    if (act === 'demo-unknown') { typeInto('YT75' + String(Math.floor(Math.random() * 1e11)).padStart(11, '0')); return; }
    if (act === 'demo-photo') {
      const k = a.dataset.for, f = k === 'qf' ? ui.qf : ui.form;
      if (!f) return;
      f.photos = [...f.photos, ...demoPhotos()];
      const box = $(k === 'qf' ? '#qf-photos' : '#f-photos');
      if (box) box.querySelectorAll('.thumb').forEach(x => x.remove()), box.insertAdjacentHTML('afterbegin', photoThumbs(f.photos, k));
      return;
    }
    if (act === 'become') { J.S.me = id; J.save(); J.toast('Вы вошли как ' + J.sname(id), J.isAdmin() ? 'Роль: админ' : 'Роль: сотрудник — настройки только для чтения', false); render(false); return; }
    if (act === 'reset') { if (await confirmBox('Сбросить демо?', 'Посылки, клиенты, журнал и настройки вернутся к исходным. Это можно отменить сразу после сброса.', 'Сбросить')) { J.reset(); ui.sel.clear(); ui.intake = {q: '', res: null, recent: []}; ui.animRoute = true; go('dashboard'); } return; }
    if (act === 'phone-close') { closePhone(); return; }
    return;
  }
  const tag = t.closest('.rt-tag');
  if (tag) { if (tag.dataset.batch) { ui.bF = tag.dataset.batch; ui.stF = 'all'; ui.q = ''; ui.sel.clear(); go('parcels'); } else { ui.stF = 's0'; ui.bF = 'none'; ui.q = ''; go('parcels'); } return; }
  const g = t.closest('[data-go]');
  if (g && main.contains(g) && !t.closest('a[href]:not([data-go]),button,input,select,label')) {
    ev.preventDefault();
    if (g.dataset.f) { ui.stF = g.dataset.f; ui.bF = ''; ui.q = ''; ui.sel.clear(); }
    if (g.dataset.batchF) { ui.bF = g.dataset.batchF; ui.stF = 'all'; ui.q = ''; ui.sel.clear(); }
    go(g.dataset.go);
    return;
  }
  if (t.closest('[data-sel],[data-selall],.cb')) return;
  const o = t.closest('[data-open]');
  if (o && main.contains(o) && !t.closest('a,button,input,select,label')) { go('p-' + o.dataset.open); return; }
  if (t.closest('#peek')) { $('#peek').classList.remove('on'); openPhone(); return; }
  if (t.closest('#phonefab')) { openPhone(); const em = $('#phonefab em'); if (em) em.hidden = true; return; }
  if (t === phoneCol && phoneCol.classList.contains('open')) closePhone();
});
document.addEventListener('change', async ev => {
  const t = ev.target;
  if (t.closest('#phonescreen') || t.closest('#solo')) return;
  if (t.matches('[data-sel]')) { t.checked ? ui.sel.add(t.dataset.sel) : ui.sel.delete(t.dataset.sel); t.closest('tr').classList.toggle('on', t.checked); const b = $('#bulkbox'); if (b) b.innerHTML = bulkBar(); const all = $('[data-selall]'); if (all) all.checked = filtered().every(p => ui.sel.has(p.id)); return; }
  if (t.matches('[data-selall]')) { const ps = ui.view === 'client' ? J.S.parcels.filter(p => p.client === ui.arg) : filtered(); ps.forEach(p => t.checked ? ui.sel.add(p.id) : ui.sel.delete(p.id)); if (ui.view === 'parcels') refreshParcels(); else render(false); return; }
  if (t.id === 'bf') { ui.bF = t.value; ui.sel.clear(); refreshParcels(); return; }
  if (t.id === 'setst') { const st = +t.value; ui.stamp = t.dataset.id; J.setStatus([t.dataset.id], st, 'исправление'); return; }
  if (t.id === 'resp') { J.setResp(t.dataset.id, t.value); return; }
  if (t.matches('[data-role]')) { J.setRole(t.dataset.role, t.value); render(false); return; }
  if (t.matches('[data-set]')) {
    const k = t.dataset.set;
    let v = k === 'mode' ? t.value : parseFloat(t.value);
    if (k !== 'mode' && !(v >= 0)) { render(false); return; }
    if (k === 'days') v = Math.max(1, Math.round(v));
    J.setSetting(k, v);
    return;
  }
  if (t.matches('[data-notify]')) { const list = [...document.querySelectorAll('[data-notify]')].filter(x => x.checked).map(x => +x.dataset.notify); J.setSetting('notify', list); return; }
  if (t.matches('[data-upl]')) { const list = await takeFiles([...t.files]); t.value = ''; if (list.length) J.addPhotos(t.dataset.upl, list); return; }
  if (t.id === 'f-file' || t.id === 'qf-file') {
    const k = t.id === 'f-file' ? 'f' : 'qf', f = k === 'f' ? ui.form : ui.qf;
    const list = await takeFiles([...t.files]); t.value = '';
    if (!f) return;
    f.photos = [...f.photos, ...list];
    const box = $(k === 'qf' ? '#qf-photos' : '#f-photos');
    if (box) { box.querySelectorAll('.thumb').forEach(x => x.remove()); box.insertAdjacentHTML('afterbegin', photoThumbs(f.photos, k)); }
    return;
  }
  if (t.id === 'mesel' || t.id === 'mesel2') { J.S.me = t.value; J.save(); render(false); return; }
  if (t.id === 'phoneclient') { if (t.value) phoneCab.login(t.value, {hello: true}); else phoneCab.logout(); return; }
  if (/^f-(batch|st|resp)$/.test(t.id) && ui.form) { ui.form[t.id.slice(2)] = t.value; return; }
});
document.addEventListener('input', ev => {
  const t = ev.target;
  if (t.closest('#phonescreen') || t.closest('#solo')) return;
  if (t.id === 'palq') { pal.q = t.value; pal.i = 0; palRender(); return; }
  if (t.id === 'q') { ui.q = t.value; refreshParcels(); return; }
  if (t.id === 'cq') { ui.cq = t.value; const b = $('#ctbody'); if (b) b.innerHTML = clientRows(); return; }
  if (t.id === 'lq') { ui.logF.q = t.value; const b = $('#logbox'); if (b) b.innerHTML = logList(); return; }
  if (t.id === 'scan') { ui.intake.q = t.value; return; }
  if (/^f-/.test(t.id) && ui.form) {
    const k = t.id.slice(2);
    if (k in ui.form) ui.form[k] = t.value;
    if (k === 'client') { const h = $('#f-cname'); if (h) h.innerHTML = cname(t.value); }
    const c = $('#calc'); if (c) c.innerHTML = calcHTML();
    if (k === 'w' || k === 'client') { const box = $('#f-photos'); if (box && ui.form.photos.some(x => x.g)) { box.querySelectorAll('.thumb').forEach(x => x.remove()); box.insertAdjacentHTML('afterbegin', photoThumbs(ui.form.photos, 'f')); } }
    return;
  }
  if (/^qf-/.test(t.id) && ui.qf) {
    const k = t.id.slice(3);
    if (k in ui.qf) ui.qf[k] = t.value;
    if (k === 'client') { const h = $('#qf-cname'); if (h) h.innerHTML = cname(t.value); }
    if (k === 'w') { const h = $('#qf-calc'); if (h) h.innerHTML = qcalc(t.value); }
  }
});
document.addEventListener('change', ev => {
  const t = ev.target;
  if (t.id === 'lwho') { ui.logF.who = t.value; const b = $('#logbox'); if (b) b.innerHTML = logList(); }
  if (t.id === 'la') { ui.logF.a = t.value; const b = $('#logbox'); if (b) b.innerHTML = logList(); }
});
document.addEventListener('submit', ev => {
  const f = ev.target;
  if (f.closest('#phonescreen') || f.closest('#solo')) return;
  ev.preventDefault();
  if (f.id === 'scanform') { doScan($('#scan').value); return; }
  if (f.id === 'quickform') {
    const q = ui.qf, track = $('#qf-track').value.trim().toUpperCase(), client = $('#qf-client').value.trim().toUpperCase(), w = parseFloat($('#qf-w').value);
    if (!J.C(client)) { $('#qf-client').focus(); J.toast('Укажите код существующего клиента', 'Новый клиент добавляется в разделе «Клиенты»', false); return; }
    if (!(w > 0)) { $('#qf-w').focus(); J.toast('Укажите вес', '', false); return; }
    if (J.S.parcels.some(p => p.track === track)) { J.toast('Такой трек-код уже есть', '', false); return; }
    const id = J.createParcel({track, client, w, desc: $('#qf-desc').value.trim() || 'Без описания', st: 4, photos: q.photos, places: 1});
    if (id) { ui.intake.recent = [id, ...ui.intake.recent].slice(0, 12); ui.intake.res = {type: 'done', id}; ui.intake.q = ''; ui.qf = null; guideDone('scan'); render(false); $('#scan')?.focus(); }
    return;
  }
  if (f.id === 'pform') { savePForm(); return; }
  if (f.id === 'cform') {
    const name = $('#c-name').value.trim();
    if (!name) { $('#c-name').focus(); return; }
    J.addClient({name, phone: $('#c-phone').value.trim()});
    return;
  }
  if (f.id === 'sform') {
    const name = $('#s-name').value.trim();
    if (!name) { $('#s-name').focus(); return; }
    J.addStaff({name, role: $('#s-role').value, loc: $('#s-loc').value});
  }
});
const savePForm = () => {
  const f = ui.form, err = $('#f-err');
  const p = ui.arg ? J.P(ui.arg) : null;
  const track = String(f.track).trim().toUpperCase(), client = String(f.client).trim().toUpperCase(), w = parseFloat(String(f.w).replace(',', '.'));
  const bad = (m, id) => { err.textContent = m; $('#' + id)?.focus(); };
  if (!track) return bad('Укажите трек-код', 'f-track');
  if (J.S.parcels.some(x => x.track === track && (!p || x.id !== p.id))) return bad('Посылка с таким трек-кодом уже есть', 'f-track');
  if (!J.C(client)) return bad('Клиент не найден — проверьте код или добавьте клиента в разделе «Клиенты»', 'f-client');
  if (!(w > 0)) return bad('Укажите вес больше нуля', 'f-w');
  const d = {track, client, w: Math.round(w * 100) / 100, places: Math.max(1, parseInt(f.places, 10) || 1), desc: String(f.desc).trim() || 'Без описания', batch: f.batch, st: +f.st, resp: f.resp, note: String(f.note).trim(), photos: f.photos};
  if (p) { J.editParcel(p.id, d); ui.form = null; go('p-' + p.id); }
  else { const id = J.createParcel(d); if (id) { ui.form = null; if ($('#follow')?.checked) phoneFollow(client); go('p-' + id); } }
};
document.addEventListener('keydown', ev => {
  if (!dlg.hidden) { if (ev.key === 'Escape') $('#dlg-no')?.click(); return; }
  if (ui.solo) return;
  if (!cmdkEl.hidden) {
    const n = pal.items.length;
    if (ev.key === 'Escape') { ev.preventDefault(); closePal(); }
    else if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (n) { pal.i = (pal.i + (ev.key === 'ArrowDown' ? 1 : -1) + n) % n; palSel(); } }
    else if (ev.key === 'Enter') { ev.preventDefault(); palGo(pal.i); }
    return;
  }
  if ((ev.ctrlKey || ev.metaKey) && ev.code === 'KeyK') { ev.preventDefault(); openPal(); return; }
  if (ev.key === 'Escape' && !$('#sheet').hidden) { $('#sheet').hidden = true; return; }
  if (ev.key === 'Escape' && !guideEl.hidden && !/^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) { closeGuide(); return; }
  const t = ev.target, typingIn = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable;
  const mod = ev.ctrlKey || ev.metaKey;
  if (t.closest && t.closest('#phonescreen')) return;
  if ((ev.key === 'Enter' || ev.key === ' ') && t.closest && t.closest('.rt-tag')) { ev.preventDefault(); t.closest('.rt-tag').dispatchEvent(new MouseEvent('click', {bubbles: true})); return; }
  if (mod && ev.code === 'KeyZ' && !ev.shiftKey && !typingIn) { ev.preventDefault(); J.undo(); return; }
  if (mod && ev.key === 'Enter') {
    if (ui.view === 'parcel') { const p = J.P(ui.arg); if (p && p.st < 6) { ev.preventDefault(); ui.stamp = p.id; J.setStatus([p.id], p.st + 1); } }
    else if (ui.view === 'form') { ev.preventDefault(); savePForm(); }
    return;
  }
  if (t.id === 'scan' && ev.key === 'Escape') { t.value = ''; ui.intake.q = ''; ui.intake.res = null; render(false); return; }
  if (ev.key === 'Enter' && ui.view === 'intake' && t.id === 'scan' && !t.value.trim() && ui.intake.res?.type === 'one') {
    const p = J.P(ui.intake.res.id); if (p && p.st < 4) { ev.preventDefault(); accept(p.id); } return;
  }
  if (typingIn || mod || ev.altKey) return;
  if (ev.key === 'Escape') { if (phoneCol.classList.contains('open')) closePhone(); else if (ui.view === 'parcel') go('parcels'); return; }
  if (ev.code === 'KeyS') { ev.preventDefault(); go('intake'); return; }
  if (ev.code === 'KeyN') { ev.preventDefault(); ui.form = null; go('new'); return; }
  if (ev.code === 'Slash') { ev.preventDefault(); openPal(); }
});

/* ---------- кабинет на весь экран (#cabinet) ---------- */
const soloEl = $('#solo');
const enterSolo = () => {
  ui.solo = true;
  J.mode = 'cab';
  document.body.classList.add('is-solo');
  $('#shell').hidden = true;
  soloEl.hidden = false;
  if (!soloCab) {
    soloCab = new J.Cab(soloEl, {solo: true, prefix: 'so', onLogin: code => { try { J.room?.presence({mode: 'cab', code: code || ''}).catch(() => {}); } catch (x) {} }});
    soloEl.insertAdjacentHTML('beforeend', `<a class="btn sm back2" href="#dashboard">${ic('back')} Кабинет сотрудника</a>`);
    soloCab.render();
  } else soloCab.render();
  try { J.room?.presence({mode: 'cab', code: soloCab.code || ''}).catch(() => {}); } catch (x) {}
  document.title = 'Кабинет клиента';
};
const leaveSolo = () => {
  ui.solo = false;
  J.mode = 'staff';
  document.body.classList.remove('is-solo');
  $('#shell').hidden = false;
  soloEl.hidden = true;
  document.title = 'Учёт посылок карго';
  try { J.room?.presence({mode: 'staff'}).catch(() => {}); } catch (x) {}
};

/* ---------- запуск ---------- */
/* localhost: десктоп и мобилка на разных портах делят состояние через serve.mjs */
const connectLocal = async () => {
  if (!/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
  let r;
  try { r = await fetch('/api/state', {cache: 'no-store'}); } catch (x) { return; }
  if (r.status !== 200 && r.status !== 204) return;
  const me = J.uid();
  let ver = 0;
  if (r.status === 200) { try { const d = await r.json(); ver = d.ver; if (J.adopt(d.state)) { J.B = d.blobs || {}; J.saveLocal(); } } catch (x) {} }
  let busy = false, again = false;
  const push = async () => {
    if (busy) { again = true; return; }
    busy = true;
    try { const res = await fetch('/api/state', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({from: me, state: J.S, blobs: J.B})}); ver = (await res.json()).ver; } catch (x) {}
    busy = false;
    if (again) { again = false; push(); }
  };
  const cmd = async d => { try { return (await (await fetch('/api/cmd', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(d)})).json()).mobile; } catch (x) { return 0; } };
  J.remote = {push, cmd};
  if (r.status === 204) push();
  const es = new EventSource('/api/events');
  es.onmessage = async ev => {
    let m;
    try { m = JSON.parse(ev.data); } catch (x) { return; }
    if (m.type === 'hello') { if (window.J_BOOT && window.J_BOOT !== m.boot) location.reload(); window.J_BOOT = m.boot; return; }
    if (m.type === 'cmd') {
      if (ui.solo && soloCab && J.C(m.code)) { soloCab.login(m.code, {hello: true, keep: false}); if (m.pid && J.P(m.pid)?.client === m.code) soloCab.open(m.pid); }
      return;
    }
    if (m.type === 'peers') {
      const el = $('#phonepeers');
      if (el) el.textContent = m.counts.mobile ? ` · мобилка онлайн` : '';
      return;
    }
    if (m.type !== 'state' || m.from === me || m.ver <= ver) return;
    try {
      const d = await (await fetch('/api/state', {cache: 'no-store'})).json();
      ver = d.ver;
      const before = JSON.stringify(J.S);
      if (!J.adopt(d.state)) return;
      J.B = d.blobs || J.B;
      J.saveLocal();
      onChange(before, {remote: true});
    } catch (x) {}
  };
};
const start = async data => {
  J.load(data || {});
  await connectLocal();
  if (data && data.form) { ui.form = data.form; ui.formFor = data.formFor; }
  phoneCab = new J.Cab($('#phonescreen'), {prefix: 'ph', onBuzz: buzz, onLogin: () => phoneSelect()});
  phoneCab.login('JK-0142');
  phoneSelect();
  window.addEventListener('hashchange', route);
  window.addEventListener('storage', ev => {
    if (ev.key !== 'jk-cargo-demo-v1' || !ev.newValue) return;
    const before = JSON.stringify(J.S);
    J.load({});
    onChange(before, {remote: true});
  });
  route();
  connectRoom();
};
/* та же ссылка на втором устройстве: смена статуса долетает до телефона */
const connectRoom = async () => {
  let room = null;
  try { room = await window.claude?.use?.('room'); } catch (x) { room = null; }
  if (!room) return;
  J.room = room;
  try { room.presence(J.mode === 'cab' ? {mode: 'cab', code: soloCab?.code || ''} : {mode: 'staff'}).catch(() => {}); } catch (x) {}
  const seen = new Map();
  room.onPeers(ch => {
    const cabs = ch.peers.filter(p => !p.sameTab && p.presence && p.presence.mode === 'cab');
    const foot = $('#phonepeers');
    if (foot) foot.textContent = cabs.length ? ` · телефонов по ссылке: ${cabs.length}` : '';
    if (J.mode !== 'staff') return;
    for (const p of cabs) {
      const code = typeof p.presence.code === 'string' ? p.presence.code : '';
      if (code && seen.get(p.peer) !== code) { seen.set(p.peer, code); J.sendClient(code); }
    }
  });
  room.on('parcel', m => { if (J.mode === 'cab' && !(m.isMe && m.sameTab)) J.applyRemote(m.data); });
  room.on('client', m => { if (J.mode === 'cab' && !(m.isMe && m.sameTab)) J.applyClient(m.data); });
};
const hot = window.claude?.hot;
try { hot?.snapshot?.(() => ({state: J.S, form: ui.form, formFor: ui.formFor})); } catch (x) {}
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
}
