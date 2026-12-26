import { Router } from 'express';
import {
  checkLoginRate,
  clearLoginFailures,
  createSession,
  destroySession,
  publicUser,
  registerLoginFailure,
  verifyCredentials,
} from '../auth.ts';
import { HttpError } from '../errors.ts';
import { loginSchema } from '../../shared/schemas.ts';

export const authRouter = Router();

authRouter.post('/login', async (req, res) => {
  const { login, password } = loginSchema.parse(req.body ?? {});
  checkLoginRate(req, login);
  const user = await verifyCredentials(login, password);
  if (!user) {
    registerLoginFailure(req, login);
    throw new HttpError(401, 'Неверный логин или пароль');
  }
  clearLoginFailures(req, login);
  createSession(res, user.id);
  res.json(publicUser(user));
});

authRouter.post('/logout', (req, res) => {
  destroySession(req, res);
  res.json({ ok: true });
});

authRouter.get('/me', (req, res) => {
  if (!req.user) throw new HttpError(401, 'Нужно войти в систему');
  res.json(publicUser(req.user));
});
