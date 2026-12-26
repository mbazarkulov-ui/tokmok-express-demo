// Служебный скрипт: рисует демо-«фото» посылок (JPEG) генератором из прежнего прототипа (legacy-static/art.js).
// Готовые файлы уже лежат в server/seed-assets/photos и demo-assets — запускать нужно только при смене демо-данных.
// Запуск: npx tsx server/scripts/gen-photos.ts
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, config } from '../config.ts';
import { DEMO_PARCELS } from '../seed-data.ts';
import { Browser } from '../../test/cdp.ts';

const artJs = fs.readFileSync(path.join(ROOT, 'legacy-static', 'art.js'), 'utf8');
const seedDir = path.join(config.seedAssetsDir, 'photos');
const demoDir = path.join(ROOT, 'demo-assets');
fs.mkdirSync(seedDir, { recursive: true });
fs.mkdirSync(demoDir, { recursive: true });

const browser = await Browser.launch(9341);

/** kind: box | bag; view: 0 — общий план, 1 — на весах, 2 — этикетка со штрихкодом. */
async function render(file: string, seed: number, kind: 'box' | 'bag', view: 0 | 1 | 2, code: string, weight: number, track: string) {
  await browser.eval(`(async () => {
    const svg = J.photo({seed: ${seed}, kind: '${kind}', n: ${view}, at: Date.now(), byName: ''},
      {code: '${code}', w: ${weight}, track: '${track}', places: 1});
    document.getElementById('ph').innerHTML = svg.replace(/广州仓 · [^<]*/, '广州仓 · фото при приёмке');
    await document.fonts.ready;
    await new Promise(r => setTimeout(r, 150));
  })()`);
  await browser.screenshot(file, 'jpeg', 82);
  console.log('  ', path.relative(ROOT, file));
}

try {
  await browser.viewport(1200, 900);
  await browser.eval(`(() => {
    document.head.innerHTML = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700&family=Permanent+Marker&display=swap"><style>html,body{margin:0;background:#000}svg{display:block;width:1200px;height:900px}</style>';
    document.body.innerHTML = '<div id="ph"></div>';
  })()`);
  await browser.eval(artJs);

  // Фото демо-посылок для заполнения базы
  let i = 0;
  for (const p of DEMO_PARCELS) {
    i++;
    if (!p.photo) continue;
    const view = p.photo === 'scale' ? 1 : p.photo === 'label' ? 2 : 0;
    await render(path.join(seedDir, `${p.track}.jpg`), i * 97 + 11, p.photo === 'bag' ? 'bag' : 'box', view, p.client, p.weight, p.track);
  }

  // Фото для показа: посылка DEMO-TRACK-001 клиента KG1001 на весах (3,5 кг) и её этикетка
  await render(path.join(demoDir, 'DEMO-TRACK-001.jpg'), 4242, 'box', 1, 'KG1001', 3.5, 'DEMO-TRACK-001');
  await render(path.join(demoDir, 'DEMO-TRACK-001-label.jpg'), 4243, 'box', 2, 'KG1001', 3.5, 'DEMO-TRACK-001');
} finally {
  await browser.close();
}
