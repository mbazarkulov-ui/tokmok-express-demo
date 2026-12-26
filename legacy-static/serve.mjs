// Локальный показ демо: десктоп (кабинет сотрудника) и мобилка (кабинет клиента) на разных портах.
// Порты — разные источники, общий localStorage у них не работает, поэтому состояние держит этот сервер
// и рассылает изменения обеим версиям через Server-Sent Events.
// Запуск: node serve.mjs   (порты меняются через DESKTOP_PORT и MOBILE_PORT)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORTS = {desktop: +process.env.DESKTOP_PORT || 5180, mobile: +process.env.MOBILE_PORT || 5181};
const TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8'};

const BOOT = Date.now().toString(36);
let store = {ver: Date.now(), state: null, blobs: {}};
const clients = new Set();
const broadcast = msg => { const s = `data: ${JSON.stringify(msg)}\n\n`; for (const c of clients) c.res.write(s); };
const peers = () => {
  const counts = {desktop: 0, mobile: 0};
  for (const c of clients) counts[c.kind]++;
  broadcast({type: 'peers', counts});
};

const handler = kind => (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/state') {
    if (req.method === 'GET') {
      if (!store.state) { res.writeHead(204, {'cache-control': 'no-store'}); res.end(); return; }
      res.writeHead(200, {'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store'});
      res.end(JSON.stringify(store));
      return;
    }
    if (req.method === 'POST') {
      let body = '';
      req.setEncoding('utf8');
      req.on('data', c => { body += c; if (body.length > 60e6) req.destroy(); });
      req.on('end', () => {
        try {
          const d = JSON.parse(body);
          if (!d.state || !Array.isArray(d.state.parcels)) throw new Error('bad state');
          store = {ver: store.ver + 1, state: d.state, blobs: d.blobs || {}};
          res.writeHead(200, {'content-type': 'application/json'});
          res.end(JSON.stringify({ver: store.ver}));
          broadcast({type: 'state', ver: store.ver, from: String(d.from || '')});
        } catch (e) { res.writeHead(400); res.end(); }
      });
      return;
    }
    res.writeHead(405); res.end(); return;
  }
  // «Глазами клиента» с десктопа: окно мобилки переключается на клиента и посылку
  if (url.pathname === '/api/cmd' && req.method === 'POST') {
    let body = '';
    req.setEncoding('utf8');
    req.on('data', c => { body += c; if (body.length > 2000) req.destroy(); });
    req.on('end', () => {
      try {
        const d = JSON.parse(body);
        const code = String(d.code || '').slice(0, 20), pid = String(d.pid || '').slice(0, 40);
        broadcast({type: 'cmd', code, pid});
        let mobile = 0;
        for (const c of clients) if (c.kind === 'mobile') mobile++;
        res.writeHead(200, {'content-type': 'application/json'});
        res.end(JSON.stringify({mobile}));
      } catch (e) { res.writeHead(400); res.end(); }
    });
    return;
  }
  if (url.pathname === '/api/events') {
    res.writeHead(200, {'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive'});
    res.write(`data: ${JSON.stringify({type: 'hello', boot: BOOT})}\n\n`);
    const c = {res, kind};
    clients.add(c);
    peers();
    req.on('close', () => { clients.delete(c); peers(); });
    return;
  }
  const rel = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
  const file = path.normalize(path.join(ROOT, rel));
  const ext = path.extname(file);
  if (!file.startsWith(ROOT + path.sep) || !TYPES[ext]) { res.writeHead(404); res.end(); return; }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); res.end(); return; }
    // мобильный порт сразу открывает кабинет клиента; десктоп — без телефона в рамке
    if (kind === 'mobile' && ext === '.html') data = Buffer.from(String(data).replace('<script src="art.js">', '<script>window.J_START="cabinet"</script>\n<script src="art.js">'));
    if (kind === 'desktop' && ext === '.html') data = Buffer.from(String(data).replace('<link rel="stylesheet" href="styles.css">', `<link rel="stylesheet" href="styles.css">\n<script>document.documentElement.classList.add('no-phone');window.J_NOPHONE=true;window.J_MOBILE_URL='http://localhost:${PORTS.mobile}/'</script>`));
    res.writeHead(200, {'content-type': TYPES[ext], 'cache-control': 'no-store'});
    res.end(data);
  });
};

for (const [kind, port] of Object.entries(PORTS)) {
  http.createServer(handler(kind)).listen(port, '127.0.0.1', () => console.log(`${kind === 'desktop' ? 'Десктоп (сотрудник)' : 'Мобилка (клиент)  '}: http://localhost:${port}/`));
}
setInterval(() => { for (const c of clients) c.res.write(': ping\n\n'); }, 25000);
