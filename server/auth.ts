// Серверные сессии: случайный токен в httpOnly-cookie, в базе хранится только его SHA-256.
// Роль и привязка к клиенту всегда берутся из базы, а не из запроса браузера.
import crypto from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import bcrypt from 'bcryptjs';
import { config } from './config.ts';
import { get, run } from './db.ts';
import { HttpError } from './errors.ts';
import type { Role, SessionUser } from '../shared/types.ts';

export interface AuthUser extends SessionUser {
  clientId: number | null;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export const hashPassword = (pw: string) => bcrypt.hashSync(pw, 10);

// Хэш-пустышка: сравнение идёт и для несуществующего логина, чтобы время ответа не выдавало логины.
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', 10);

interface UserRow {
  id: number;
  login: string;
  name: string;
  role: Role;
  password_hash: string;
  client_id: number | null;
  client_code: string | null;
}

const USER_SELECT = `
  SELECT u.id, u.login, u.name, u.role, u.password_hash, u.client_id, c.code AS client_code
  FROM users u LEFT JOIN clients c ON c.id = u.client_id`;

const toAuthUser = (r: UserRow): AuthUser => ({
  id: r.id,
  login: r.login,
  name: r.name,
  role: r.role,
  clientId: r.client_id,
  clientCode: r.client_code,
});

export const publicUser = (u: AuthUser): SessionUser => ({
  id: u.id,
  login: u.login,
  name: u.name,
  role: u.role,
  clientCode: u.clientCode,
});

export async function verifyCredentials(login: string, password: string): Promise<AuthUser | null> {
  const row = get<UserRow>(`${USER_SELECT} WHERE u.login = ?`, login.trim());
  const ok = await bcrypt.compare(password, row?.password_hash ?? DUMMY_HASH);
  return row && ok ? toAuthUser(row) : null;
}

export function createSession(res: Response, userId: number): void {
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = Date.now() + config.sessionTtlMs;
  run('DELETE FROM sessions WHERE expires_at < ?', Date.now());
  run('INSERT INTO sessions(token_hash, user_id, expires_at) VALUES (?, ?, ?)', sha256(token), userId, expires);
  res.cookie(config.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.cookieSecure,
    maxAge: config.sessionTtlMs,
    path: '/',
  });
}

export function destroySession(req: Request, res: Response): void {
  const token = req.cookies?.[config.cookieName];
  if (typeof token === 'string') run('DELETE FROM sessions WHERE token_hash = ?', sha256(token));
  res.clearCookie(config.cookieName, { path: '/' });
}

/** Подгружает пользователя по cookie, если сессия жива. */
export const loadUser: RequestHandler = (req, _res, next) => {
  const token = req.cookies?.[config.cookieName];
  if (typeof token === 'string' && token.length > 20) {
    const row = get<UserRow & { expires_at: number }>(
      `${USER_SELECT} JOIN sessions s ON s.user_id = u.id WHERE s.token_hash = ? AND s.expires_at > ?`,
      sha256(token),
      Date.now(),
    );
    if (row) req.user = toAuthUser(row);
  }
  next();
};

export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Нужно войти в систему'));
  next();
};

export const requireRole =
  (...roles: Role[]): RequestHandler =>
  (req, _res, next) => {
    if (!req.user) return next(new HttpError(401, 'Нужно войти в систему'));
    if (!roles.includes(req.user.role)) return next(new HttpError(403, 'Недостаточно прав'));
    next();
  };

export const requireStaff = requireRole('admin', 'staff');
export const requireAdmin = requireRole('admin');
export const requireClient: RequestHandler = (req, _res, next) => {
  if (!req.user) return next(new HttpError(401, 'Нужно войти в систему'));
  if (req.user.role !== 'client' || !req.user.clientId) return next(new HttpError(403, 'Недостаточно прав'));
  next();
};

/** Пользователь гарантированно есть после requireAuth/requireRole. */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new HttpError(401, 'Нужно войти в систему');
  return req.user;
}

/** Ограничение подбора пароля: не больше 10 неудачных попыток за 10 минут с одного адреса на один логин. */
const failures = new Map<string, { count: number; until: number }>();
const WINDOW = 10 * 60_000;

export function checkLoginRate(req: Request, login: string): void {
  const key = `${req.ip}|${login.toLowerCase()}`;
  const f = failures.get(key);
  if (f && f.until > Date.now() && f.count >= 10) {
    throw new HttpError(429, 'Слишком много попыток входа. Подождите 10 минут.');
  }
}

export function registerLoginFailure(req: Request, login: string): void {
  const key = `${req.ip}|${login.toLowerCase()}`;
  const f = failures.get(key);
  if (!f || f.until < Date.now()) failures.set(key, { count: 1, until: Date.now() + WINDOW });
  else f.count++;
}

export function clearLoginFailures(req: Request, login: string): void {
  failures.delete(`${req.ip}|${login.toLowerCase()}`);
}

/** Запросы, меняющие данные, принимаем только со своего же адреса (защита от CSRF вдобавок к SameSite). */
export function sameOrigin(req: Request, _res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
  const origin = req.get('origin');
  if (!origin) return next();
  try {
    // req.host — адрес, по которому открыли сайт; за доверенным прокси Express берёт его из X-Forwarded-Host.
    if (new URL(origin).host !== req.host) return next(new HttpError(403, 'Запрос с чужого адреса отклонён'));
  } catch {
    return next(new HttpError(403, 'Запрос с чужого адреса отклонён'));
  }
  next();
}
