// Статусы посылки — единый источник для сервера и интерфейса.

export const STATUSES = [
  {
    key: 'cn_received',
    label: 'Принята на складе в Китае',
    short: 'Склад в Китае',
    notify: 'Посылка принята на складе в Китае.',
  },
  {
    key: 'cn_sent',
    label: 'Отправлена из Китая',
    short: 'Отправлена',
    notify: 'Посылка отправлена из Китая.',
  },
  {
    key: 'in_transit',
    label: 'В пути',
    short: 'В пути',
    notify: 'Посылка в пути в Кыргызстан.',
  },
  {
    key: 'kg_arrived',
    label: 'Прибыла в Кыргызстан',
    short: 'Прибыла в КР',
    notify: 'Посылка прибыла в Кыргызстан.',
  },
  {
    key: 'kg_warehouse',
    label: 'На складе в Кыргызстане',
    short: 'Склад в КР',
    notify: 'Посылка поступила на склад в Кыргызстане.',
  },
  {
    key: 'ready',
    label: 'Готова к выдаче',
    short: 'Готова к выдаче',
    notify: 'Посылка готова к выдаче. Её можно забрать на складе.',
  },
  {
    key: 'delivered',
    label: 'Выдана клиенту',
    short: 'Выдана',
    notify: 'Посылка выдана. Спасибо, что пользуетесь нашим карго.',
  },
] as const;

export type StatusKey = (typeof STATUSES)[number]['key'];
export type StatusDef = (typeof STATUSES)[number];

export const STATUS_KEYS = STATUSES.map((s) => s.key) as [StatusKey, ...StatusKey[]];

const byKey = new Map<string, StatusDef>(STATUSES.map((s) => [s.key, s]));

export function isStatusKey(v: unknown): v is StatusKey {
  return typeof v === 'string' && byKey.has(v);
}

export function statusDef(key: string): StatusDef | undefined {
  return byKey.get(key);
}

export function statusLabel(key: string | null | undefined): string {
  if (!key) return '—';
  return byKey.get(key)?.label ?? key;
}

/** Статус в середине фразы: «отправлена из Китая». Строчной делается только первая буква — названия стран остаются с заглавной. */
export function statusPhrase(key: string | null | undefined): string {
  const label = statusLabel(key);
  return label.charAt(0).toLowerCase() + label.slice(1);
}

/** Порядковый номер статуса (0…6), -1 если не найден. */
export function statusIndex(key: string): number {
  return STATUSES.findIndex((s) => s.key === key);
}

/**
 * Группы для сводки. Состав групп — допущение DEMO, его нужно согласовать с компанией.
 */
export const STATUS_GROUPS = {
  inTransit: ['cn_sent', 'in_transit'] as StatusKey[],
  arrived: ['kg_arrived', 'kg_warehouse'] as StatusKey[],
  ready: ['ready'] as StatusKey[],
  delivered: ['delivered'] as StatusKey[],
};

export const INITIAL_STATUS: StatusKey = 'cn_received';
