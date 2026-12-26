import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cookieParser from 'cookie-parser';
import { config } from './config.ts';
import { loadUser, sameOrigin } from './auth.ts';
import { errorHandler, HttpError } from './errors.ts';
import { authRouter } from './routes/auth.ts';
import { parcelsRouter } from './routes/parcels.ts';
import { clientsRouter } from './routes/clients.ts';
import { overviewRouter } from './routes/overview.ts';
import { myRouter } from './routes/my.ts';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);

  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Referrer-Policy', 'same-origin');
    res.set('X-Frame-Options', 'DENY');
    next();
  });

  app.use('/api', express.json({ limit: '100kb' }), cookieParser(), loadUser, sameOrigin);
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/api/auth', authRouter);
  app.use('/api/parcels', parcelsRouter);
  app.use('/api/clients', clientsRouter);
  app.use('/api/my', myRouter);
  app.use('/api', overviewRouter);
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Метод API не найден')));

  // Готовая сборка интерфейса (npm run build). В режиме разработки интерфейс отдаёт Vite.
  const indexHtml = path.join(config.distDir, 'index.html');
  if (fs.existsSync(indexHtml)) {
    app.use(express.static(config.distDir, { index: false, maxAge: '1h' }));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.set('Cache-Control', 'no-cache');
      // Путь задаёт сервер, а не посетитель. dotfiles: allow — иначе папка с точкой в пути к проекту даёт 404.
      res.sendFile(indexHtml, { dotfiles: 'allow' });
    });
  } else {
    app.get('/', (_req, res) => {
      res
        .type('text/plain; charset=utf-8')
        .send('API работает. Интерфейс: запустите «npm run dev» и откройте http://localhost:5173, или соберите его командой «npm run build».');
    });
  }

  app.use(errorHandler);
  return app;
}
