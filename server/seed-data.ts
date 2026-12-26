// Демонстрационные данные. Все имена, телефоны и трек-коды вымышлены.
import type { StatusKey } from '../shared/statuses.ts';

export const DEMO_STAFF = [
  { login: 'admin', password: 'admin123', role: 'admin' as const, name: 'Айбек Садыров' },
  { login: 'operator', password: 'operator123', role: 'staff' as const, name: 'Нургуль Осмонова' },
];

export const DEMO_CLIENTS = [
  { code: 'KG1001', name: 'Айгерим Токтосунова', phone: '+996 700 000 101', password: 'client1001', daysAgo: 210 },
  { code: 'KG1002', name: 'Бакыт Асанов', phone: '+996 700 000 102', password: 'client1002', daysAgo: 160 },
  { code: 'KG1003', name: 'Мээрим Абдыкадырова', phone: '+996 700 000 103', password: 'client1003', daysAgo: 95 },
  { code: 'KG1004', name: 'Тимур Ким', phone: '+996 700 000 104', password: null, daysAgo: 64 },
  { code: 'KG1005', name: 'Жылдыз Мамытова', phone: '+996 700 000 105', password: null, daysAgo: 21 },
  { code: 'KG1006', name: 'ОсОО «Демо Маркет»', phone: '+996 700 000 106', password: null, daysAgo: 120 },
];

export interface DemoParcel {
  track: string;
  client: string;
  weight: number;
  tariff: number;
  status: StatusKey;
  /** Сколько дней назад посылка принята на складе в Китае. */
  daysAgo: number;
  description: string;
  note?: string;
  /** Вид «фото»: коробка, пакет, на весах, этикетка. null — без фото. */
  photo: 'box' | 'bag' | 'scale' | 'label' | null;
}

export const DEMO_PARCELS: DemoParcel[] = [
  { track: 'YT2612180044571', client: 'KG1001', weight: 2.4, tariff: 250, status: 'ready', daysAgo: 16, description: 'Кроссовки, 2 пары', photo: 'box' },
  { track: 'SF1462093378', client: 'KG1001', weight: 0.8, tariff: 250, status: 'in_transit', daysAgo: 8, description: 'Чехлы для телефонов, 20 шт', photo: 'bag' },
  { track: 'JT3108854462190', client: 'KG1001', weight: 5.15, tariff: 250, status: 'delivered', daysAgo: 27, description: 'Детская одежда', photo: 'scale' },
  { track: '7812004563318', client: 'KG1001', weight: 1.3, tariff: 250, status: 'cn_received', daysAgo: 1, description: 'Косметика', note: 'Внутри стекло — упаковать в плёнку', photo: 'label' },
  { track: 'YT2612112210984', client: 'KG1002', weight: 12.6, tariff: 250, status: 'kg_warehouse', daysAgo: 14, description: 'Автозапчасти', note: 'Две коробки скреплены вместе', photo: 'box' },
  { track: 'SF1461877201', client: 'KG1002', weight: 3.2, tariff: 250, status: 'cn_sent', daysAgo: 4, description: 'Пуховик', photo: 'bag' },
  { track: 'JT3108712009346', client: 'KG1002', weight: 0.45, tariff: 250, status: 'delivered', daysAgo: 31, description: 'Наушники', photo: null },
  { track: 'YT2612155530218', client: 'KG1003', weight: 7.8, tariff: 250, status: 'kg_arrived', daysAgo: 11, description: 'Постельное бельё', photo: 'scale' },
  { track: '4310987765432', client: 'KG1003', weight: 1.9, tariff: 250, status: 'in_transit', daysAgo: 7, description: 'Игрушки', photo: null },
  { track: 'SF1462240019', client: 'KG1004', weight: 4.4, tariff: 250, status: 'ready', daysAgo: 15, description: 'Инструменты', note: 'Клиент просил позвонить перед выдачей', photo: 'box' },
  { track: 'YT2612201187603', client: 'KG1005', weight: 2.05, tariff: 250, status: 'cn_received', daysAgo: 0, description: 'Сумки, 3 шт', photo: 'bag' },
  { track: 'JT3109001127755', client: 'KG1006', weight: 24.5, tariff: 220, status: 'in_transit', daysAgo: 9, description: 'Светодиодные ленты, оптовая партия', note: 'Хрупкое. Оптовый тариф — по договорённости', photo: 'box' },
  { track: '7812009984021', client: 'KG1006', weight: 18.2, tariff: 220, status: 'kg_warehouse', daysAgo: 13, description: 'Кухонные принадлежности', note: 'Оптовый тариф — по договорённости', photo: 'label' },
  { track: 'YT2612190077312', client: 'KG1004', weight: 0.6, tariff: 250, status: 'cn_sent', daysAgo: 3, description: 'Зарядные устройства', photo: null },
];
