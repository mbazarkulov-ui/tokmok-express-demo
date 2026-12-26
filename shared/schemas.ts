// Схемы проверки данных (Zod) — одни и те же на сервере и в формах.
import { z } from 'zod';
import { STATUS_KEYS } from './statuses.ts';
import { parseDecimal } from './money.ts';

// Сообщения об ошибках по умолчанию — на русском.
z.config(z.locales.ru());

const trimmed = (max: number) => z.string().trim().max(max, `Не длиннее ${max} символов`);

const optionalText = (max: number) =>
  z.preprocess(
    (v) => (v == null ? '' : v),
    trimmed(max),
  );

export const loginSchema = z.object({
  login: z.string().trim().min(1, 'Введите логин').max(64),
  password: z.string().min(1, 'Введите пароль').max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const trackSchema = z
  .string({ error: 'Укажите трек-код' })
  .trim()
  .toUpperCase()
  .min(1, 'Укажите трек-код')
  .min(4, 'Трек-код слишком короткий')
  .max(40, 'Трек-код не длиннее 40 символов')
  .regex(/^[A-Z0-9-]+$/, 'Только латинские буквы, цифры и дефис');

export const clientCodeSchema = z
  .string({ error: 'Укажите код клиента' })
  .trim()
  .toUpperCase()
  .min(1, 'Укажите код клиента')
  .max(20, 'Код клиента не длиннее 20 символов')
  .regex(/^[A-Z0-9-]+$/, 'Только латинские буквы, цифры и дефис');

export const weightSchema = z.preprocess(
  parseDecimal,
  z
    .number({ error: 'Укажите вес числом' })
    .positive('Вес должен быть больше нуля')
    .max(5000, 'Вес не больше 5000 кг'),
);

export const tariffSchema = z.preprocess(
  parseDecimal,
  z
    .number({ error: 'Укажите тариф числом' })
    .min(0, 'Тариф не может быть отрицательным')
    .max(1_000_000, 'Слишком большой тариф'),
);

export const parcelInputSchema = z.object({
  track: trackSchema,
  clientCode: clientCodeSchema,
  weight: weightSchema,
  tariff: tariffSchema,
  description: optionalText(500),
  internalNote: optionalText(1000),
});
export type ParcelFormValues = z.input<typeof parcelInputSchema>;
export type ParcelInput = z.output<typeof parcelInputSchema>;

/** Создание: можно сразу указать начальный статус. */
export const parcelCreateSchema = parcelInputSchema.extend({
  status: z.enum(STATUS_KEYS).optional(),
});

export const statusChangeSchema = z.object({
  status: z.enum(STATUS_KEYS, { error: 'Выберите статус' }),
  comment: optionalText(300),
});
export type StatusChangeInput = z.output<typeof statusChangeSchema>;

export const clientCreateSchema = z.object({
  code: clientCodeSchema,
  name: z.string().trim().min(2, 'Укажите имя или название').max(120),
  phone: optionalText(30).refine((v) => v === '' || /^[+\d\s()-]{5,30}$/.test(v), 'Телефон в формате +996 …'),
  password: z.preprocess(
    (v) => (v == null ? '' : v),
    z.string().refine((v) => v === '' || v.length >= 6, 'Пароль не короче 6 символов').pipe(z.string().max(128)),
  ),
});
export type ClientFormValues = z.input<typeof clientCreateSchema>;

export const clientUpdateSchema = clientCreateSchema.omit({ code: true });

export const settingsSchema = z.object({
  tariffPerKg: tariffSchema,
});
export type SettingsFormValues = z.input<typeof settingsSchema>;

export const parcelListQuerySchema = z.object({
  q: z.string().trim().max(60).optional().default(''),
  status: z.union([z.enum(STATUS_KEYS), z.literal(''), z.literal('all')]).optional().default(''),
  sort: z.enum(['new', 'old']).optional().default('new'),
  clientId: z.coerce.number().int().positive().optional(),
  page: z.coerce.number().int().min(1).max(10000).optional().default(1),
  pageSize: z.coerce.number().int().min(5).max(200).optional().default(25),
});
