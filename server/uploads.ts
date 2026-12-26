// Загрузка фото: только JPEG/PNG/WebP, ограничение размера, проверка сигнатуры файла.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { config } from './config.ts';
import { HttpError } from './errors.ts';

const EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export const ALLOWED_PHOTO_TYPES = Object.keys(EXT);

export const photoUpload = multer({
  storage: multer.diskStorage({
    destination: config.uploadDir,
    filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${EXT[file.mimetype] ?? '.bin'}`),
  }),
  limits: { fileSize: config.maxPhotoBytes, files: 1, fields: 20 },
  fileFilter: (_req, file, cb) => {
    if (EXT[file.mimetype]) cb(null, true);
    else cb(new HttpError(400, 'Допустимы только фото JPG, PNG или WebP', { photo: 'Допустимы только JPG, PNG или WebP' }));
  },
}).single('photo');

/** Проверяет, что содержимое файла действительно картинка нужного типа. */
export function assertImageFile(file: Express.Multer.File): void {
  const fd = fs.openSync(file.path, 'r');
  const head = Buffer.alloc(12);
  fs.readSync(fd, head, 0, 12, 0);
  fs.closeSync(fd);
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  const isPng = head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = head.toString('ascii', 0, 4) === 'RIFF' && head.toString('ascii', 8, 12) === 'WEBP';
  const ok =
    (file.mimetype === 'image/jpeg' && isJpeg) ||
    (file.mimetype === 'image/png' && isPng) ||
    (file.mimetype === 'image/webp' && isWebp);
  if (!ok) {
    removeUpload(file.filename);
    throw new HttpError(400, 'Файл повреждён или это не изображение', { photo: 'Файл не похож на изображение' });
  }
}

/** Безопасный путь к файлу в папке uploads (имя не может выйти за её пределы). */
export function uploadPath(name: string): string {
  const base = path.basename(name);
  return path.join(config.uploadDir, base);
}

export function removeUpload(name: string | null | undefined): void {
  if (!name) return;
  fs.rm(uploadPath(name), { force: true }, () => {});
}
