/* Кабинет клиента: в рамке телефона рядом с сотрудником и на весь экран (#cabinet). */
{
const J = window.J;
const e = J.e;
const GROUPS = {active: p => p.st < 5, ready: p => p.st === 5, done: p => p.st === 6, all: () => true};
const GLAB = {active: 'В работе', ready: 'Готовы', done: 'Выданы', all: 'Все'};

J.Cab = class {
  constructor(root, opt = {}) {
    this.root = root;
    this.solo = !!opt.solo;
    this.px = opt.prefix || 'cb';
    this.onBuzz = opt.onBuzz || (() => {});
    this.onLogin = opt.onLogin || (() => {});
    this.code = null;
    this.scr = 'list';
    this.pid = null;
    this.grp = 'active';
    this.q = '';
    this.flash = null;
    root.innerHTML = `<div class="cab${this.solo ? ' solo-cab' : ''}">
      ${this.solo ? '' : '<div class="island"></div><div class="sbar"><span class="tm"></span><span class="ic"><i style="height:4px"></i><i style="height:6px"></i><i style="height:8px"></i><i style="height:10px"></i><svg width="25" height="12" viewBox="0 0 25 12" aria-hidden="true"><rect x=".5" y=".5" width="21" height="11" rx="3" fill="none" stroke="currentColor" opacity=".5"/><rect x="2" y="2" width="15" height="8" rx="1.5" fill="currentColor"/><rect x="22.5" y="4" width="2" height="4" rx="1" fill="currentColor" opacity=".5"/></svg></span></div>'}
      <div class="view"></div>
      <button class="push" type="button" data-c="push" aria-live="polite"></button>
      <div class="hello" role="status"></div>
    </div>`;
    this.cab = root.firstElementChild;
    this.view = this.cab.querySelector('.view');
    this.pushEl = this.cab.querySelector('.push');
    this.helloEl = this.cab.querySelector('.hello');
    this.sbar = this.cab.querySelector('.sbar');
    root.addEventListener('click', ev => this.click(ev));
    root.addEventListener('input', ev => this.input(ev));
    root.addEventListener('submit', ev => this.submit(ev));
    if (this.sbar) { const tick = () => { this.sbar.querySelector('.tm').textContent = J.time(Date.now()); }; tick(); setInterval(tick, 20000); }
  }

  /* ----- данные клиента (только своё, без сотрудников и примечаний) ----- */
  mine() { return J.S.parcels.filter(p => p.client === this.code).sort((a, b) => J.upd(b) - J.upd(a)); }
  notifs() { return J.S.notifs.filter(n => n.client === this.code); }
  unread() { return this.notifs().filter(n => !n.read).length; }

  login(code, opt = {}) {
    const c = J.C(code);
    if (!c) { this.logout(); return; }
    const changed = this.code !== code;
    this.code = code;
    if (changed || !opt.keep) { this.scr = 'list'; this.pid = null; this.grp = 'active'; this.q = ''; }
    this.render();
    if (changed && opt.hello) this.hello(`Вход: ${c.code} · ${c.name.split(' ')[0]}`);
    if (changed) this.onLogin(code);
  }
  logout() { this.code = null; this.scr = 'list'; this.pid = null; this.render(); this.onLogin(null); }
  open(pid) { this.scr = 'det'; this.pid = pid; this.render(); }
  hello(t) {
    this.helloEl.textContent = t;
    this.helloEl.classList.add('on');
    clearTimeout(this.ht);
    this.ht = setTimeout(() => this.helloEl.classList.remove('on'), 1800);
  }
  push(n) {
    if (!n || n.client !== this.code) return;
    this.pushN = n;
    this.pushEl.innerHTML = `<span class="ap">ЖҮК</span><span><span class="h"><span>ЖҮК карго</span><span>сейчас</span></span><b>${e(n.t)}</b><span>${e(n.b)}</span></span>`;
    this.pushEl.classList.remove('on');
    void this.pushEl.offsetWidth;
    this.pushEl.classList.add('on');
    this.flash = n.pids[0] || null;
    this.render();
    this.onBuzz();
    try { if (this.solo) navigator.vibrate?.(120); } catch (x) {}
    clearTimeout(this.pt);
    this.pt = setTimeout(() => this.hidePush(), 6000);
  }
  hidePush(ids) {
    if (ids && this.pushN && !ids.includes(this.pushN.id)) return;
    this.pushEl.classList.remove('on');
  }

  /* ----- отрисовка ----- */
  render() {
    const body = this.view.querySelector('.body');
    const keep = body && this.lastScr === this.scr + this.pid ? body.scrollTop : 0;
    let html;
    if (!this.code || !J.C(this.code)) html = this.loginHTML();
    else if (this.scr === 'det' && J.P(this.pid) && J.P(this.pid).client === this.code) html = this.detHTML(J.P(this.pid));
    else if (this.scr === 'ntf') html = this.ntfHTML();
    else if (this.scr === 'prof') html = this.profHTML();
    else { this.scr = 'list'; html = this.listHTML(); }
    this.view.innerHTML = html;
    this.view.style.cssText = 'flex:1;display:flex;flex-direction:column;min-height:0';
    if (this.sbar) this.sbar.classList.toggle('red', !this.code || this.scr === 'list');
    const nb = this.view.querySelector('.body');
    if (nb && keep) nb.scrollTop = keep;
    this.lastScr = this.scr + this.pid;
    const tr = this.view.querySelector('.gal .tr');
    if (tr) tr.addEventListener('scroll', () => {
      const i = Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth));
      this.view.querySelectorAll('.dots i').forEach((d, k) => d.classList.toggle('on', k === i));
    }, {passive: true});
    if (this.flash) setTimeout(() => { this.flash = null; }, 1700);
  }
  tabs(cur) {
    const u = this.unread();
    const b = (k, ic, t) => `<button type="button" data-c="nav" data-s="${k}" aria-current="${cur === k}">${J.ic(ic)}${t}${k === 'ntf' && u ? `<em>${u}</em>` : ''}</button>`;
    return `<nav class="tabs" aria-label="Разделы кабинета">${b('list', 'box', 'Посылки')}${b('ntf', 'bell', 'Уведомления')}${b('prof', 'user', 'Профиль')}</nav>`;
  }
  loginHTML() {
    const id = this.px;
    return `<div class="login">
      <div class="logo">ЖҮК</div>
      <p>Посылки из Китая — где они сейчас, сколько весят и сколько к оплате. Уведомим, как только посылка будет готова.</p>
      <form data-f="login" novalidate>
        <label for="${id}-code">Код клиента<input id="${id}-code" name="code" autocomplete="username" placeholder="JK-0142" spellcheck="false"></label>
        <label for="${id}-pin">PIN-код<input id="${id}-pin" name="pin" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="current-password"></label>
        <div class="err" id="${id}-err"></div>
        <button class="btnc" type="submit">Войти</button>
        <div class="note">Демо-входы:</div>
        <div class="demo"><button type="button" data-c="demo" data-code="JK-0142">JK-0142 · 1234</button><button type="button" data-c="demo" data-code="JK-0118">JK-0118 · 4321</button></div>
      </form>
    </div>`;
  }
  item(p) {
    const ph = p.photos[0];
    const tr = p.track;
    return `<li data-c="open" data-id="${e(p.id)}" class="${this.flash === p.id ? 'flash' : ''}">
      <div class="thumb">${ph ? J.photoHTML(p, ph, true) : J.ic('box')}</div>
      <div>
        <h4>${e(p.desc)}</h4>
        <div class="tn">${e(tr.slice(0, -4))}<b>${e(tr.slice(-4))}</b></div>
        <div class="bar7 s${p.st}">${J.ST.map((s, i) => `<i class="${i <= p.st ? 'on' : ''}"></i>`).join('')}</div>
        <div class="ln s${p.st}"><b class="${p.st === 5 ? 'y' : ''}">${J.ST[p.st].s}</b><span>${J.when(J.upd(p))}</span></div>
      </div>
    </li>`;
  }
  listItems() {
    const q = this.q.trim().toUpperCase();
    let ps = this.mine();
    if (q) ps = ps.filter(p => p.track.toUpperCase().includes(q) || p.desc.toUpperCase().includes(q));
    else ps = ps.filter(GROUPS[this.grp]);
    if (!ps.length) return `<div class="nores">${q ? `По «${e(this.q)}» ничего не нашлось` : 'Здесь пока пусто'}</div>`;
    return `<ul class="list">${ps.map(p => this.item(p)).join('')}</ul>`;
  }
  listHTML() {
    const c = J.C(this.code), ps = this.mine();
    const ready = ps.filter(p => p.st === 5);
    const due = ready.reduce((a, p) => a + (p.paid ? 0 : J.cost(p)), 0);
    const cnt = f => ps.filter(f).length;
    const first = c.name.split(' ')[0];
    return `<div class="body">
      <div class="hero"><div class="br"><b>ЖҮК</b><span class="code">${e(c.code)}</span></div>
        <h2>Салам, ${e(first)}!</h2><p>${ps.length} ${J.plural(ps.length, 'посылка', 'посылки', 'посылок')} · ${cnt(p => p.st >= 1 && p.st <= 3)} в пути</p></div>
      ${ready.length ? `<button type="button" class="ready" data-c="grp" data-g="ready"><b>${ready.length} ${J.plural(ready.length, 'посылка готова', 'посылки готовы', 'посылок готовы')} к выдаче</b><span>${due ? 'К оплате ' + J.money(due) + ' · ' : ''}склад пн–сб 10:00–19:00</span>${J.ic('chev')}</button>`
        : `<button type="button" class="ready none" data-c="grp" data-g="active"><b>Готовых к выдаче пока нет</b><span>Пришлём уведомление, как только посылка приедет</span>${J.ic('bell')}</button>`}
      <div class="sum3"><div><b>${cnt(p => p.st === 0)}</b><small><i class="dot s0"></i>Китай</small></div><div><b>${cnt(p => p.st >= 1 && p.st <= 3)}</b><small><i class="dot s2"></i>в пути</small></div><div><b>${cnt(p => p.st === 4 || p.st === 5)}</b><small><i class="dot s4"></i>Бишкек</small></div></div>
      <div class="cs">${J.ic('search')}<label class="sr" for="${this.px}-q">Поиск по трек-коду</label><input id="${this.px}-q" type="search" data-c="q" placeholder="Поиск по трек-коду" value="${e(this.q)}" autocomplete="off"></div>
      <div class="seg3" role="group" aria-label="Фильтр">${Object.keys(GROUPS).map(k => `<button type="button" data-c="grp" data-g="${k}" aria-pressed="${this.grp === k && !this.q}">${GLAB[k]} ${cnt(GROUPS[k])}</button>`).join('')}</div>
      <div class="items">${this.listItems()}</div>
    </div>${this.tabs('list')}`;
  }
  detHTML(p) {
    const b = J.Bt(p.batch);
    const cost = J.cost(p);
    const upd = J.upd(p);
    const photos = p.photos;
    const eta = b && p.st >= 1 && p.st <= 2 ? J.eta(b) : null;
    return `<div class="topbar"><button type="button" data-c="back" aria-label="Назад">${J.ic('back')}</button><h3>Посылка …${e(J.tail(p.track))}</h3></div>
    <div class="body"><div class="det">
      ${photos.length ? `<div class="gal"><div class="tr">${photos.map(ph => `<figure>${J.photoHTML(p, ph, true)}</figure>`).join('')}</div>${photos.length > 1 ? `<div class="dots">${photos.map((x, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</div>` : `<div class="nophoto">${J.ic('camera')}<span>Фото появится, когда склад его добавит</span></div>`}
      <div class="bigst s${p.st}"><small>Статус · шаг ${p.st + 1} из 7</small><b class="${p.st === 5 ? 'y' : ''}">${J.ST[p.st].t}</b><div class="bar7 s${p.st}">${J.ST.map((x, i) => `<i class="${i <= p.st ? 'on' : ''}"></i>`).join('')}</div><span class="note">обновлено ${J.when(upd)}${eta ? ` · ожидаем около ${J.date(eta)}` : ''}</span></div>
      <div class="info">
        <div><small>Вес</small><b>${J.kg2(p.w)} кг</b></div>
        <div><small>${p.paid ? 'Оплачено' : 'К оплате'}</small><b class="${!p.paid && p.st >= 5 ? 'due' : ''}">${J.money(cost)}</b></div>
        <div><small>Что внутри</small><b style="font-size:17px">${e(p.desc)}</b></div>
        <div><small>Партия</small><b>${e(J.bcode(b))}</b></div>
      </div>
      ${p.st === 5 ? `<div class="pick"><b>Покажите этот код на складе</b>${J.barcode(p.track)}<span class="mono">${e(p.track)}</span><small>Склад в Бишкеке · пн–сб 10:00–19:00${p.paid ? '' : ' · оплата при выдаче'}</small></div>` : ''}
      <div class="tl"><h3 style="margin-bottom:10px">Движение</h3><ol class="trk">${J.ST.map((s, i) => {
        const h = J.stAt(p, i);
        const cls = i < p.st ? 'done' : i === p.st ? 'cur s' + i : 'todo';
        return `<li class="${cls}"><span class="dot">${i <= p.st ? J.ic('check') : i + 1}</span><div class="t">${s.t}</div><time>${h ? J.when(h.at) : i <= p.st ? '—' : ''}</time></li>`;
      }).join('')}</ol></div>
      <div class="ln plain" style="justify-content:flex-start;gap:6px"><span>Трек-код</span><b class="mono" style="font-weight:600">${e(p.track)}</b></div>
    </div></div>${this.tabs('list')}`;
  }
  ntfHTML() {
    const ns = this.notifs();
    return `<div class="topbar"><h3 style="padding-left:10px;flex:1">Уведомления</h3>${ns.some(n => !n.read) ? '<button type="button" data-c="readall" style="width:auto;padding:0 10px;font-weight:600">Прочитать все</button>' : ''}</div>
    <div class="body">${ns.length ? `<ul class="nlist">${ns.map(n => `<li class="${n.read ? '' : 'unread'}" data-c="nopen" data-id="${e(n.id)}"><i></i><div><b>${e(n.t)}</b><span>${e(n.b)}</span><time>${J.ago(n.at)}</time></div></li>`).join('')}</ul>` : '<div class="nores">Уведомлений пока нет</div>'}</div>${this.tabs('ntf')}`;
  }
  profHTML() {
    const c = J.C(this.code), st = J.S.settings;
    return `<div class="topbar"><h3 style="padding-left:10px">Профиль</h3></div>
    <div class="body"><div class="prof">
      <div class="row" style="gap:12px"><span class="av lg">${e(J.initials(c.name))}</span><div><b>${e(c.name)}</b><div class="note">${e(c.code)}${c.phone ? ' · ' + e(c.phone) : ''}</div></div></div>
      <div class="addr"><b>Ваш адрес склада в Китае</b><span>Укажите его продавцу на Taobao, 1688 или Pinduoduo:</span><div class="cn mono">广州市白云区 示例路 88号 3栋<br>收件人: ${e(c.code)}<br>电话: 138 0000 0000</div><button type="button" class="btnc out" data-c="copy">${J.ic('copy')} Копировать адрес</button><span class="note">Адрес-пример для демо</span></div>
      <div class="addr"><b>Склад в Бишкеке</b><span>Выдача пн–сб 10:00–19:00. Назовите код ${e(c.code)} или покажите штрихкод из карточки посылки.</span></div>
      <div class="addr"><b>Тариф</b><span>${J.money(st.tariff)} за кг · минимум ${J.kg(st.min)} кг · вес округляется до ${String(st.step).replace('.', ',')} кг${st.mode === 'up' ? ' вверх' : ''}</span></div>
      <button type="button" class="btnc out" data-c="logout">${J.ic('out')} Выйти</button>
    </div></div>${this.tabs('prof')}`;
  }

  /* ----- события ----- */
  click(ev) {
    const t = ev.target.closest('[data-c]');
    if (!t || !this.root.contains(t)) return;
    const c = t.dataset.c;
    if (c === 'demo') {
      const code = t.dataset.code, f = t.closest('form');
      f.elements.code.value = code;
      f.elements.pin.value = J.C(code)?.pin || '';
      this.login(code, {hello: false});
    } else if (c === 'open') this.open(t.dataset.id);
    else if (c === 'back') { this.scr = 'list'; this.render(); }
    else if (c === 'grp') { this.grp = t.dataset.g; this.q = ''; this.scr = 'list'; this.render(); }
    else if (c === 'nav') { this.scr = t.dataset.s; this.pid = null; this.render(); }
    else if (c === 'nopen') {
      const n = J.S.notifs.find(x => x.id === t.dataset.id);
      if (!n) return;
      J.readNotifs(this.code, [n.id]);
      if (n.pids[0] && J.P(n.pids[0])) this.open(n.pids[0]);
    } else if (c === 'readall') J.readNotifs(this.code);
    else if (c === 'push') {
      const n = this.pushN;
      this.hidePush();
      if (n) { J.readNotifs(this.code, [n.id]); if (n.pids[0] && J.P(n.pids[0])) this.open(n.pids[0]); }
    } else if (c === 'logout') this.logout();
    else if (c === 'copy') {
      const cl = J.C(this.code);
      const txt = `广州市白云区 示例路 88号 3栋\n收件人: ${cl.code}\n电话: 138 0000 0000`;
      Promise.resolve().then(() => navigator.clipboard.writeText(txt)).then(() => this.hello('Адрес скопирован'), () => this.hello('Не удалось скопировать — выделите адрес вручную'));
    }
  }
  input(ev) {
    if (ev.target.dataset.c !== 'q') return;
    this.q = ev.target.value;
    const box = this.view.querySelector('.items');
    if (box) box.innerHTML = this.listItems();
    this.view.querySelectorAll('.seg3 button').forEach(b => b.setAttribute('aria-pressed', String(!this.q && b.dataset.g === this.grp)));
  }
  submit(ev) {
    const f = ev.target;
    if (f.dataset.f !== 'login') return;
    ev.preventDefault();
    let code = f.elements.code.value.trim().toUpperCase().replace(/\s+/g, '');
    const m = code.match(/^JK-?(\d{1,4})$/);
    if (m) code = 'JK-' + m[1].padStart(4, '0');
    const c = J.C(code);
    const err = f.querySelector('.err');
    if (!c || c.pin !== f.elements.pin.value.trim()) { err.textContent = 'Неверный код клиента или PIN'; return; }
    this.login(code);
  }
};
}
