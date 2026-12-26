// Минимальный клиент Chrome DevTools Protocol: headless Chrome без Playwright.
import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME_PATHS = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].filter(Boolean) as string[];

type Handler = (params: any) => void;

export class Browser {
  private ws!: WebSocket;
  private id = 0;
  private pending = new Map<number, { resolve: (v: any) => void; reject: (e: Error) => void }>();
  private listeners = new Map<string, Set<Handler>>();
  private proc!: ChildProcess;
  private profile!: string;
  private vp = { width: 1280, height: 800, mobile: false };

  static async launch(port = 9333): Promise<Browser> {
    const exe = CHROME_PATHS.find((p) => fs.existsSync(p));
    if (!exe) throw new Error('Chrome не найден. Укажите путь в CHROME_PATH.');
    const b = new Browser();
    b.profile = fs.mkdtempSync(path.join(os.tmpdir(), 'tokmok-cdp-'));
    b.proc = spawn(
      exe,
      [
        '--headless=new',
        `--remote-debugging-port=${port}`,
        `--user-data-dir=${b.profile}`,
        '--no-first-run',
        '--no-default-browser-check',
        '--disable-gpu',
        '--hide-scrollbars',
        '--lang=ru-RU',
        'about:blank',
      ],
      { stdio: 'ignore' },
    );
    let target: any;
    for (let i = 0; i < 60 && !target; i++) {
      await sleep(250);
      try {
        const list = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()) as any[];
        target = list.find((t) => t.type === 'page');
      } catch {
        /* Chrome ещё стартует */
      }
    }
    if (!target) throw new Error('Не удалось подключиться к Chrome');
    b.ws = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise<void>((res, rej) => {
      b.ws.onopen = () => res();
      b.ws.onerror = () => rej(new Error('WebSocket error'));
    });
    b.ws.onmessage = (ev) => {
      const msg = JSON.parse(String(ev.data));
      if (msg.id && b.pending.has(msg.id)) {
        const p = b.pending.get(msg.id)!;
        b.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(`${msg.error.message}`));
        else p.resolve(msg.result);
      } else if (msg.method) {
        b.listeners.get(msg.method)?.forEach((h) => h(msg.params));
      }
    };
    await b.send('Page.enable');
    await b.send('Runtime.enable');
    return b;
  }

  send<T = any>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => this.pending.set(id, { resolve, reject }));
  }

  on(method: string, h: Handler): void {
    if (!this.listeners.has(method)) this.listeners.set(method, new Set());
    this.listeners.get(method)!.add(h);
  }

  async eval<T = any>(expression: string): Promise<T> {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) {
      throw new Error(`eval: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
    }
    return r.result.value as T;
  }

  async viewport(width: number, height: number, mobile = false): Promise<void> {
    this.vp = { width, height, mobile };
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  }

  async navigate(url: string): Promise<void> {
    const loaded = new Promise<void>((res) => {
      const h = () => {
        this.listeners.get('Page.loadEventFired')?.delete(h);
        res();
      };
      this.on('Page.loadEventFired', h);
    });
    await this.send('Page.navigate', { url });
    await loaded;
  }

  /** Ждёт, пока выражение станет истинным. */
  async waitFor(expression: string, timeout = 8000, what = expression): Promise<void> {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      if (await this.eval<boolean>(`!!(${expression})`).catch(() => false)) return;
      await sleep(100);
    }
    throw new Error(`Не дождались: ${what}`);
  }

  /** Настоящий клик мышью по центру элемента (селектор или текст кнопки/ссылки). */
  async click(selector: string): Promise<void> {
    const box = await this.eval<{ x: number; y: number } | null>(`(() => {
      const el = ${findEl(selector)};
      if (!el) return null;
      el.scrollIntoView({block: 'center'});
      const r = el.getBoundingClientRect();
      return {x: r.left + r.width / 2, y: r.top + r.height / 2};
    })()`);
    if (!box) throw new Error(`Элемент не найден: ${selector}`);
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
      await this.send('Input.dispatchMouseEvent', { type, x: box.x, y: box.y, button: 'left', clickCount: 1 });
    }
  }

  /** Ввод текста в поле, как это делает пользователь (с событиями input для React). */
  async type(selector: string, text: string): Promise<void> {
    await this.eval(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) throw new Error('нет поля ${selector.replace(/'/g, '')}');
      el.focus();
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, '');
      el.dispatchEvent(new Event('input', {bubbles: true}));
    })()`);
    await this.send('Input.insertText', { text });
  }

  async select(selector: string, value: string): Promise<void> {
    await this.eval(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, ${JSON.stringify(value)});
      el.dispatchEvent(new Event('change', {bubbles: true}));
    })()`);
  }

  async screenshot(file: string, format: 'png' | 'jpeg' = 'png', quality = 85, fullPage = false): Promise<void> {
    const params: Record<string, unknown> = { format };
    if (format === 'jpeg') params.quality = quality;
    if (!fullPage) {
      const r = await this.send<{ data: string }>('Page.captureScreenshot', params);
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
      return;
    }
    // Вся страница: прокручиваем (срабатывают анимации появления при прокрутке), затем растягиваем окно
    // на высоту страницы и снимаем обычный кадр. captureBeyondViewport перезапускает CSS-анимации,
    // и на снимке строки таблиц выходили полупрозрачными.
    const { width, height, mobile } = this.vp;
    await this.eval(`(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += innerHeight * 0.7) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); })()`);
    const full = await this.eval<number>('Math.ceil(document.documentElement.scrollHeight)');
    await this.send('Emulation.setDeviceMetricsOverride', { width, height: Math.min(Math.max(full, height), 12000), deviceScaleFactor: 1, mobile });
    await sleep(1500);
    try {
      const r = await this.send<{ data: string }>('Page.captureScreenshot', params);
      fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
    } finally {
      await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    }
  }

  async close(): Promise<void> {
    try {
      await this.send('Browser.close');
    } catch {
      /* уже закрыт */
    }
    await sleep(300);
    try {
      this.proc.kill();
    } catch {
      /* ignore */
    }
    try {
      fs.rmSync(this.profile, { recursive: true, force: true });
    } catch {
      /* профиль может быть ещё занят */
    }
  }
}

/** JS-выражение поиска элемента: CSS-селектор или «text=Текст» (кнопка/ссылка/подпись с таким текстом). */
function findEl(selector: string): string {
  if (selector.startsWith('text=')) {
    const t = JSON.stringify(selector.slice(5));
    return `[...document.querySelectorAll('button, a, [role=button], label, [role=tab], [role=option]')].find(e => e.offsetParent !== null && e.textContent.trim() === ${t})
      || [...document.querySelectorAll('button, a, [role=button], label, [role=tab], [role=option]')].find(e => e.offsetParent !== null && e.textContent.includes(${t}))`;
  }
  return `document.querySelector(${JSON.stringify(selector)})`;
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
