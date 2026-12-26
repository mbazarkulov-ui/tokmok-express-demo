// Расчёт стоимости доставки и форматирование чисел — общие для сервера и интерфейса.

/**
 * Стоимость доставки = Вес × Тариф за 1 кг, с округлением до тыйына (2 знака).
 * Минимальный вес, округление веса и дополнительные сборы не применяются:
 * эти правила нужно согласовать с компанией.
 */
export function calcCost(weightKg: number, tariffPerKg: number): number {
  if (!Number.isFinite(weightKg) || !Number.isFinite(tariffPerKg)) return 0;
  return Math.round(weightKg * tariffPerKg * 100) / 100;
}

export const CURRENCY = 'сом';

const somFmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const kgFmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 });
const intFmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });

export function formatSom(v: number | null | undefined): string {
  return `${somFmt.format(Number(v) || 0)} ${CURRENCY}`;
}

/** Сумма без названия валюты («2 412,5») — для крупных цифр, где «сом» подписан отдельно. */
export function formatSomAmount(v: number | null | undefined): string {
  return somFmt.format(Number(v) || 0);
}

export function formatKg(v: number | null | undefined): string {
  return `${kgFmt.format(Number(v) || 0)} кг`;
}

export function formatInt(v: number | null | undefined): string {
  return intFmt.format(Number(v) || 0);
}

/** Разбирает число из строки с запятой или точкой: «3,5» → 3.5. Пустая строка → undefined. */
export function parseDecimal(v: unknown): unknown {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string') return v;
  const s = v.replace(/\s|\u00a0/g, '').replace(',', '.');
  if (s === '') return undefined;
  const n = Number(s);
  return Number.isNaN(n) ? v : n;
}
