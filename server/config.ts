import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// .env необязателен: без него работают значения по умолчанию.
const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const resolveDir = (v: string | undefined, fallback: string) =>
  v ? path.resolve(ROOT, v) : path.join(ROOT, fallback);

/**
 * Каким прокси верить в заголовках X-Forwarded-* (настройка Express «trust proxy»).
 * По умолчанию — только самому компьютеру с сервером: так работает туннель cloudflared.
 * За балансировщиком хостинга (Render) нужно TRUST_PROXY=true, иначе все посетители видны
 * под адресом балансировщика и лимит попыток входа срабатывает сразу на всех.
 */
export function parseTrustProxy(v: string | undefined): boolean | number | string {
  if (!v) return 'loopback';
  if (v === 'true' || v === 'false') return v === 'true';
  return /^\d+$/.test(v) ? Number(v) : v;
}

export const config = {
  port: Number(process.env.PORT) || 4300,
  dataDir: resolveDir(process.env.DATA_DIR, 'data'),
  uploadDir: resolveDir(process.env.UPLOAD_DIR, 'uploads'),
  distDir: path.join(ROOT, 'dist'),
  seedAssetsDir: path.join(ROOT, 'server', 'seed-assets'),
  sessionTtlMs: (Number(process.env.SESSION_TTL_HOURS) || 12) * 3600_000,
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  maxPhotoBytes: (Number(process.env.MAX_PHOTO_MB) || 5) * 1024 * 1024,
  cookieName: 'tokmok_sid',
};

export const dbPath = path.join(config.dataDir, 'cargo.db');

fs.mkdirSync(config.dataDir, { recursive: true });
fs.mkdirSync(config.uploadDir, { recursive: true });
