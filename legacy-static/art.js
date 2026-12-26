/* Графика: иконки, штрихкод Code 128, «фото» со склада, схема маршрута. */
{
const J = window.J = window.J || {};

J.e = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

J.rnd = seed => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/* ---------- иконки ---------- */
const IC = {
  route:'<circle cx="5" cy="18" r="2"/><circle cx="19" cy="6" r="2"/><path d="M7 18h7a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h7"/>',
  scan:'<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3"/><path d="M8 9v6M11 9v6M13.5 9v6M16 9v6"/>',
  box:'<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20a6.5 6.5 0 0 0-3.5-5.8"/>',
  badge:'<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8 17a4 4 0 0 1 8 0"/>',
  log:'<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/>',
  bell:'<path d="M6 9a6 6 0 1 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  sliders:'<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a1 1 0 0 1 1-1h9"/>',
  truck:'<path d="M2 6h12v10H2zM14 9h4l3 3.5V16h-7"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  cash:'<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  warn:'<path d="M12 3.5 2.5 20h19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
  edit:'<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  home:'<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',
  chev:'<path d="m9 6 6 6-6 6"/>',
  out:'<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  send:'<path d="M4 12 20 4l-6 16-3-7z"/>',
  more:'<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  play:'<path d="M7 4.5v15l12-7.5z"/>',
  pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  kb:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
};
J.ic = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || ''}</svg>`;

/* ---------- штрихкод Code 128 (набор B) ---------- */
const C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');
J.barcode = (txt, h = 60) => {
  const vals = [104];
  for (const ch of String(txt)) { const v = ch.charCodeAt(0) - 32; vals.push(v >= 0 && v < 95 ? v : 0); }
  let sum = 104;
  for (let i = 1; i < vals.length; i++) sum += vals[i] * i;
  vals.push(sum % 103, 106);
  let x = 10, d = '';
  for (const v of vals) {
    const p = C128[v];
    for (let i = 0; i < p.length; i++) { const w = +p[i]; if (i % 2 === 0) d += `M${x} 0h${w}v${h}h-${w}z`; x += w; }
  }
  return `<svg viewBox="0 0 ${x + 10} ${h}" preserveAspectRatio="none" role="img" aria-label="Штрихкод ${J.e(txt)}"><path d="${d}" fill="currentColor"/></svg>`;
};

/* ---------- «фото» со склада в Гуанчжоу ---------- */
const WALL = ['#d3d5cf','#d9d2c3','#c9cdd1','#d6cfc6','#c4cbc2'];
const FLOOR = ['#9e978a','#918b82','#a69c89','#8c918d'];
const KR = [['#ddb47c','#c4955b','#a3773f'],['#d6ab72','#bb8b52','#99703a'],['#e2bd88','#c99f66','#a88048']];
const pad = n => String(n).padStart(2, '0');
const stampTxt = (at, by) => { const d = new Date(at); return `广州仓 · ${pad(d.getDate())}.${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}${by ? ' · ' + by : ''}`; };

function bg(r) {
  const wall = WALL[Math.floor(r() * WALL.length)], floor = FLOOR[Math.floor(r() * FLOOR.length)];
  const off = r() * 120;
  let s = `<rect width="400" height="300" fill="${wall}"/>`;
  // стеллажи вдали: синие стойки, оранжевые балки, коробки на полках
  s += '<g opacity=".38">';
  for (let k = 0; k < 4; k++) {
    const x = -40 + off + k * 140;
    s += `<rect x="${x}" y="0" width="7" height="196" fill="#2f5d8a"/><rect x="${x + 118}" y="0" width="7" height="196" fill="#2f5d8a"/>`;
    s += `<rect x="${x}" y="58" width="125" height="7" fill="#e07b26"/><rect x="${x}" y="128" width="125" height="7" fill="#e07b26"/>`;
    for (let j = 0; j < 3; j++) {
      const bw = 26 + r() * 30, bh = 22 + r() * 26, bx = x + 10 + j * 38;
      s += `<rect x="${bx}" y="${58 - bh}" width="${bw}" height="${bh}" fill="#c29a66"/><rect x="${bx}" y="${128 - bh * .8}" width="${bw * .9}" height="${bh * .8}" fill="#b98f5b"/>`;
    }
  }
  s += '</g>';
  s += `<rect y="196" width="400" height="104" fill="${floor}"/>`;
  s += `<polygon points="0,${250 + r() * 20} 400,${226 + r() * 20} 400,${236 + r() * 20} 0,${262 + r() * 20}" fill="#e6c229" opacity=".55"/>`;
  s += '<polygon points="0,0 170,0 40,300 0,300" fill="#fff" opacity=".08"/>';
  return s;
}
function boxShape(r, code, places, cx, base, sc = 1) {
  const bw = (130 + r() * 70) * sc, bh = (84 + r() * 46) * sc, d = (56 + r() * 40) * sc;
  const dx = d * .56, dy = -d * .42;
  const bx = cx - (bw + dx) / 2, by = base - bh;
  const K = KR[Math.floor(r() * KR.length)];
  let s = `<polygon points="${bx + 8},${base} ${bx + bw},${base} ${bx + bw + dx},${base + dy} ${bx + bw + dx + 64 * sc},${base + dy + 16} ${bx + bw + 52 * sc},${base + 20} ${bx + 24},${base + 12}" fill="#000" opacity=".17"/>`;
  s += `<polygon points="${bx},${by} ${bx + dx},${by + dy} ${bx + bw + dx},${by + dy} ${bx + bw},${by}" fill="${K[0]}"/>`;
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${K[1]}"/>`;
  s += `<polygon points="${bx + bw},${by} ${bx + bw + dx},${by + dy} ${bx + bw + dx},${by + bh + dy} ${bx + bw},${by + bh}" fill="${K[2]}"/>`;
  s += `<path d="M${bx} ${by}H${bx + bw}" stroke="#fff" stroke-opacity=".4" stroke-width="1.5"/>`;
  s += `<path d="M${bx + dx / 2} ${by + dy / 2}H${bx + bw + dx / 2}" stroke="#000" stroke-opacity=".18" stroke-width="1.2"/>`;
  // скотч
  const yellowTape = r() < .35, tc = yellowTape ? '#efc534' : '#efdcb3', to = yellowTape ? .92 : .7;
  const tw = 22 * sc, tx = bx + bw / 2 - tw / 2;
  s += `<polygon points="${tx},${by} ${tx + tw},${by} ${tx + tw + dx},${by + dy} ${tx + dx},${by + dy}" fill="${tc}" opacity="${to}"/>`;
  s += `<rect x="${tx}" y="${by}" width="${tw}" height="${bh * .3}" fill="${tc}" opacity="${to}"/>`;
  if (yellowTape) s += `<text x="${tx + tw / 2}" y="${by + bh * .22}" font-size="${9 * sc}" fill="#c0262d" text-anchor="middle" font-family="sans-serif">易碎</text>`;
  // наклейка продавца на боковой грани
  s += `<g transform="matrix(${dx / 100},${dy / 100},0,1,${bx + bw},${by})"><rect x="18" y="${bh * .18}" width="64" height="${bh * .38}" fill="#f7f7f2"/>`;
  for (let i = 0; i < 9; i++) s += `<rect x="${24 + i * 6}" y="${bh * .22}" width="${1 + (i % 3)}" height="${bh * .18}" fill="#333"/>`;
  s += '</g>';
  // код клиента маркером
  const fs = Math.min(40 * sc, bw / 4.6);
  const ang = (-5 + r() * 6).toFixed(1);
  s += `<text x="${bx + bw * .08}" y="${by + bh * .74}" font-family="'Permanent Marker',cursive" font-size="${fs}" fill="#141414" transform="rotate(${ang} ${bx + bw * .08} ${by + bh * .74})">${J.e(code)}</text>`;
  if (places > 1) s += `<text x="${bx + bw * .1}" y="${by + bh * .93}" font-family="'Permanent Marker',cursive" font-size="${fs * .55}" fill="#141414">1/${places}</text>`;
  return {s, top: by + dy, left: bx, right: bx + bw + dx};
}
function bagShape(r, code, cx, base, sc = 1) {
  const w = (110 + r() * 50) * sc, h = (64 + r() * 30) * sc;
  const dark = r() < .4;
  const C = dark ? ['#2d2c30', '#1e1d21', '#4a4950'] : ['#e9ebed', '#cdd2d6', '#ffffff'];
  let s = `<ellipse cx="${cx + 18 * sc}" cy="${base + 4}" rx="${w * 1.05}" ry="${12 * sc}" fill="#000" opacity=".17"/>`;
  s += `<path d="M${cx - w} ${base} Q${cx - w - 14 * sc} ${base - h * 1.2} ${cx - w * .4} ${base - h * 1.55} Q${cx} ${base - h * 1.8} ${cx + w * .5} ${base - h * 1.5} Q${cx + w + 16 * sc} ${base - h * 1.12} ${cx + w} ${base} Z" fill="${C[0]}"/>`;
  s += `<path d="M${cx + w * .1} ${base} Q${cx + w * .7} ${base - h * .4} ${cx + w} ${base} Z" fill="${C[1]}"/>`;
  s += `<path d="M${cx - w * .6} ${base - h * 1.2} Q${cx - w * .2} ${base - h * .9} ${cx + w * .1} ${base - h * 1.35} M${cx - w * .2} ${base - h * .4} Q${cx + w * .2} ${base - h * .7} ${cx + w * .6} ${base - h * .3}" stroke="${C[2]}" stroke-opacity=".55" stroke-width="${3 * sc}" fill="none" stroke-linecap="round"/>`;
  const lx = cx - w * .45, ly = base - h * 1.05, lw = w * .9, lh = h * .62, ang = (-6 + r() * 8).toFixed(1);
  s += `<g transform="rotate(${ang} ${lx} ${ly})"><rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" fill="#fbfbf7"/><rect x="${lx - 6}" y="${ly + lh * .35}" width="${lw + 12}" height="${lh * .22}" fill="#efdcb3" opacity=".55"/>`;
  s += `<text x="${lx + lw * .08}" y="${ly + lh * .7}" font-family="'Permanent Marker',cursive" font-size="${Math.min(30 * sc, lw / 4.4)}" fill="#141414">${J.e(code)}</text></g>`;
  return {s, top: base - h * 1.7, left: cx - w, right: cx + w};
}
function scaleShape(r, w, code, kind) {
  let s = '';
  // платформа весов
  s += '<polygon points="70,262 300,262 350,226 128,226" fill="#000" opacity=".16" transform="translate(16 12)"/>';
  s += '<polygon points="70,262 300,262 350,226 128,226" fill="#5b6066"/>';
  s += '<polygon points="70,262 300,262 300,272 70,272" fill="#3c4045"/>';
  s += '<polygon points="300,262 350,226 350,236 300,272" fill="#2d3135"/>';
  s += '<path d="M70 262H300" stroke="#fff" stroke-opacity=".25"/>';
  // стойка и индикатор
  s += '<rect x="318" y="84" width="9" height="148" fill="#3c4045"/>';
  s += '<rect x="262" y="40" width="124" height="66" rx="6" fill="#e9e7e2"/><rect x="262" y="96" width="124" height="10" fill="#cfcbc4"/>';
  s += '<rect x="272" y="50" width="104" height="38" rx="3" fill="#18241a"/>';
  s += `<text x="366" y="79" text-anchor="end" font-family="'JetBrains Mono',monospace" font-weight="700" font-size="24" fill="#a6f36d">${Number(w).toFixed(2)}</text>`;
  s += '<text x="272" y="100" font-family="sans-serif" font-size="8" fill="#6b6760">kg</text>';
  const shape = kind === 'bag' ? bagShape(r, code, 200, 238, .72) : boxShape(r, code, 1, 200, 240, .62);
  return s + shape.s;
}
function labelShape(r, track, code) {
  let s = '<rect x="40" y="40" width="320" height="230" fill="#c49a62"/><rect x="40" y="40" width="320" height="230" fill="#000" opacity=".06"/>';
  s += '<g transform="rotate(-2 200 150)"><rect x="70" y="62" width="262" height="178" fill="#fbfbf7"/><rect x="70" y="62" width="262" height="178" fill="none" stroke="#000" stroke-opacity=".08"/>';
  s += `<text x="86" y="92" font-family="sans-serif" font-size="13" fill="#222">快递 · 广州</text>`;
  s += `<g transform="translate(86 104) scale(${230 / 260} 1)" color="#111">${J.barcode(track, 58).replace('<svg ', '<svg width="260" height="58" ')}</g>`;
  s += `<text x="86" y="186" font-family="'JetBrains Mono',monospace" font-size="15" fill="#111">${J.e(track)}</text>`;
  s += `<text x="86" y="224" font-family="'Permanent Marker',cursive" font-size="26" fill="#111">${J.e(code)}</text></g>`;
  return s;
}
/* p: {seed, kind}; ctx: {code, w, track, places}; i: номер снимка (0 — общий план, 1 — на весах, 2 — этикетка) */
J.photo = (ph, ctx) => {
  const r = J.rnd(ph.seed * 7 + (ph.n || 0) * 131 + 3);
  let s = '<svg class="ph" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Фото посылки со склада">';
  s += bg(r);
  if (ph.n === 1) s += scaleShape(r, ctx.w, ctx.code, ph.kind);
  else if (ph.n === 2) s += labelShape(r, ctx.track, ctx.code);
  else {
    if (ph.kind === 'bag') s += bagShape(r, ctx.code, 196 + (r() - .5) * 40, 252).s;
    else {
      if (ctx.places > 1) s += boxShape(r, ctx.code, ctx.places, 280, 214, .55).s;
      s += boxShape(r, ctx.code, ctx.places, 190 + (r() - .5) * 40, 256).s;
    }
  }
  s += `<rect y="276" width="400" height="24" fill="#000" opacity=".5"/><text x="10" y="293" font-family="'JetBrains Mono',monospace" font-size="12" fill="#fff">${J.e(stampTxt(ph.at, ph.byName))}</text>`;
  return s + '</svg>';
};

/* ---------- схема маршрута ---------- */
/* m: {items:[{id, code, f, route, n, kg, day, days, late, eta}], pend:{n,kg}, today} */
const MARKS = [[0, 0], [1, .70], [3, .84], [5, 1]];
const easeOut = t => 1 - (1 - t) ** 3;
function pointAt(P, f) {
  f = Math.max(0, Math.min(1, f));
  let k = 0;
  while (k < MARKS.length - 2 && f > MARKS[k + 1][1]) k++;
  const [ia, fa] = MARKS[k], [ib, fb] = MARKS[k + 1];
  const t = fb === fa ? 0 : (f - fa) / (fb - fa);
  const segs = [];
  let total = 0;
  for (let i = ia; i < ib; i++) { const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); segs.push(L); total += L; }
  let dist = t * total;
  for (let i = 0; i < segs.length; i++) {
    if (dist <= segs[i] || i === segs.length - 1) {
      const a = P[ia + i], b = P[ia + i + 1], u = segs[i] ? Math.min(1, dist / segs[i]) : 0;
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
    }
    dist -= segs[i];
  }
  return P[ib];
}
J.drawRoute = (svg, m, animate) => {
  const W = Math.max(640, svg.clientWidth || 820);
  const H = Math.round(Math.max(380, Math.min(430, W * .46)));
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.style.height = H + 'px';
  const y = Math.round(H * .6), x0 = W * .075, xk = W * .55, xb = W * .76, xe = W * .925, o = Math.min(58, H * .155);
  const path = s => [[x0, y], [xk, y], [xk + o, y + s * o], [xb, y + s * o], [xe - o, y + s * o], [xe, y]];
  const P = {torugart: path(-1), irkeshtam: path(1)};
  const pl = pts => pts.map(p => p.join(',')).join(' ');
  const r = J.rnd(7);
  let s = '';
  // крупные названия стран
  s += `<text x="${x0 - 8}" y="${H * .2}" font-family="var(--f-mark)" font-weight="900" font-size="${Math.min(92, W * .1)}" fill="var(--ink)" opacity=".06">Китай</text>`;
  s += `<text x="${xb + 38}" y="${H * .2}" font-family="var(--f-mark)" font-weight="900" font-size="${Math.min(42, (W - xb - 50) / 4.6)}" fill="var(--ink)" opacity=".09">Кыргызстан</text>`;
  // горы Тянь-Шаня у границы
  let mt = `${xk - 30},${y - o - 18}`;
  for (let x = xk - 30; x < xe + 20; x += 22 + r() * 18) mt += ` ${x + 11},${y - o - 34 - r() * 46} ${x + 26},${y - o - 18 - r() * 10}`;
  mt += ` ${xe + 30},${y - o - 18}`;
  s += `<polygon points="${mt}" fill="var(--ink)" opacity=".06"/>`;
  // граница
  s += `<path d="M${xb + 30} 14V${H - 14}" stroke="var(--ink)" stroke-opacity=".38" stroke-width="2" stroke-dasharray="1 7" stroke-linecap="round"/>`;
  s += `<text x="${xb + 38}" y="${H - 16}" class="rt-sub">граница</text>`;
  // шкала дней по стволу (при сроке 14 дней)
  for (let d = 1; d <= 9; d++) {
    const x = x0 + (d / 14) / .70 * (xk - x0);
    s += `<path d="M${x} ${y + 9}v7" stroke="var(--ink)" stroke-opacity=".4" stroke-width="1.5"/>`;
    if (d % 2 === 0) s += `<text x="${x}" y="${y + 33}" text-anchor="middle" class="rt-sub">${d} дн.</text>`;
  }
  // дороги
  for (const k of ['irkeshtam', 'torugart']) {
    s += `<polyline points="${pl(P[k])}" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`;
    s += `<polyline points="${pl(P[k])}" fill="none" stroke="var(--paper)" stroke-width="1.6" stroke-dasharray="7 8" stroke-linejoin="round"/>`;
  }
  // узлы
  const node = (x, yy, big) => big
    ? `<rect x="${x - 12}" y="${yy - 12}" width="24" height="24" rx="3" fill="var(--ink)"/><rect x="${x - 5}" y="${yy - 5}" width="10" height="10" rx="1" fill="var(--paper)"/>`
    : `<circle cx="${x}" cy="${yy}" r="9" fill="var(--paper)" stroke="var(--ink)" stroke-width="3.5"/>`;
  const lab = (x, yy, t, sub, anchor = 'middle') => `<text x="${x}" y="${yy}" text-anchor="${anchor}" class="rt-node" font-size="23">${t}</text><text x="${x}" y="${yy + 17}" text-anchor="${anchor}" class="rt-sub">${sub}</text>`;
  s += node(x0, y, true) + node(xk, y) + node(xb, y - o) + node(xb, y + o) + node(xe, y, true);
  s += lab(x0 - 12, y + 58, 'Гуанчжоу', 'склад · отправка', 'start');
  s += lab(xk, y + 58, 'Кашгар', 'перегрузка');
  s += lab(xb, y - o + 30, 'Торугарт', 'погранпереход');
  s += lab(xb, y + o - 34, 'Иркештам', 'через Ош');
  s += lab(xe, y + o + 26, 'Бишкек', 'склад КР');
  // ярлыки партий
  const TH = 40, LV = 46;
  const placed = [];
  const tags = [];
  const items = m.items.slice().sort((a, b) => a.f - b.f);
  if (m.pend && m.pend.n) items.unshift({pend: true, f: 0, route: 'torugart', n: m.pend.n, kg: m.pend.kg});
  for (const it of items) {
    const [px, py] = pointAt(P[it.route], it.f);
    let side = it.route === 'irkeshtam' && it.f > .70 && it.f < 1 ? 'down' : 'up';
    const l1 = it.pend ? 'Ждут отправки' : J.e(it.code);
    const l2 = it.pend ? `${it.n} пос. · ${Math.round(it.kg)} кг` : `${it.n} пос. · ${Math.round(it.kg)} кг · ${it.late > 0 ? `+${it.late} дн. к сроку` : `день ${it.day}/${it.days}`}`;
    const TW = Math.max(128, Math.round(l2.length * 6.7 + 24));
    const flip = px + TW - 12 > W - 6;
    const x1 = flip ? px - TW + 12 : px - 12, x2 = x1 + TW;
    const fit = (sd, l0) => {
      let lv = l0, box;
      for (;; lv++) {
        const y1 = sd === 'up' ? py - 20 - lv * LV - TH : py + 20 + lv * LV;
        box = {x1, x2, y1, y2: y1 + TH};
        if (lv >= 4 || !placed.some(q => q.x1 < box.x2 + 6 && box.x1 < q.x2 + 6 && q.y1 < box.y2 + 4 && box.y1 < q.y2 + 4)) break;
      }
      return {lv, box};
    };
    let {lv, box} = fit(side, it.f >= 1 ? 1 : 0);
    if (box.y1 < 4 && side === 'up') { side = 'down'; ({lv, box} = fit('down', 0)); }
    placed.push(box);
    tags.push({...it, side, flip, lv, TW, l1, l2});
  }
  const tagSvg = (t, px, py) => {
    const up = t.side === 'up', stem = 20 + t.lv * LV, TW = t.TW;
    const ty = up ? -stem - TH : stem;
    const tx = t.flip ? -TW + 12 : -12;
    const fill = t.pend ? 'var(--c0)' : t.late > 0 ? 'var(--red)' : 'var(--c2)';
    const tc = 'var(--on-tag)';
    const attrs = t.pend ? 'data-go="parcels" data-st="0"' : `data-batch="${J.e(t.id)}"`;
    return `<g class="rt-tag" ${attrs} tabindex="0" role="button" aria-label="${t.pend ? 'Посылки на складе в Китае' : 'Партия ' + J.e(t.code)}" transform="translate(${px} ${py})">
      <title>${t.pend ? 'Приняты в Гуанчжоу, ждут следующей партии' : `Партия ${J.e(t.code)}: отправлена ${J.date(t.sent)}, ожидается ${J.date(t.eta)}`}</title>
      <path d="M0 0V${up ? -stem : stem}" stroke="${fill}" stroke-width="2"/>
      <rect class="tg" x="${tx}" y="${ty}" width="${TW}" height="${TH}" rx="7" fill="${fill}"/>
      <text x="${tx + 10}" y="${ty + 17}" font-family="var(--f-mark)" font-weight="800" font-size="17" fill="${tc}">${t.l1}</text>
      <text x="${tx + 10}" y="${ty + 33}" font-family="var(--f-ui)" font-size="12.5" fill="${tc}" opacity=".9">${t.l2}</text>
      <circle r="7.5" fill="${fill}" stroke="var(--paper)" stroke-width="3"/>
    </g>`;
  };
  const tagLayer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  svg.innerHTML = s;
  svg.appendChild(tagLayer);
  const draw = k => {
    tagLayer.innerHTML = tags.slice().sort((a, b) => b.lv - a.lv).map(t => {
      const [px, py] = pointAt(P[t.route], t.f * k);
      return tagSvg(t, px, py);
    }).join('');
  };
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) { draw(1); return; }
  const t0 = performance.now(), dur = 1500;
  const step = now => {
    const k = Math.min(1, (now - t0) / dur);
    draw(easeOut(k));
    if (k < 1 && svg.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};
}
