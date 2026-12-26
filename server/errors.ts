import type { ErrorRequestHandler } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const notFound = (what = 'Запись не найдена') => new HttpError(404, what);

function zodFields(err: ZodError): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || '_';
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    const fields = zodFields(err);
    res.status(400).json({ error: Object.values(fields)[0] ?? 'Проверьте введённые данные', fields });
    return;
  }
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message, fields: err.fields });
    return;
  }
  if (err instanceof multer.MulterError) {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Фото слишком большое'
        : err.code === 'LIMIT_UNEXPECTED_FILE'
          ? 'Можно прикрепить только одно фото'
          : 'Не удалось принять файл';
    res.status(400).json({ error: msg, fields: { photo: msg } });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Некорректный JSON в запросе' });
    return;
  }
  console.error('[error]', err);
  res.status(500).json({ error: 'Внутренняя ошибка сервера. Попробуйте ещё раз.' });
};
