// Типы ответов API — общие для сервера и интерфейса.
import type { StatusKey } from './statuses.ts';

export type Role = 'admin' | 'staff' | 'client';

export interface SessionUser {
  id: number;
  login: string;
  name: string;
  role: Role;
  clientCode: string | null;
}

export interface HistoryEntry {
  id: number;
  oldStatus: StatusKey | null;
  newStatus: StatusKey;
  comment: string | null;
  createdAt: string;
  /** Только для сотрудников: кто изменил. Клиенту не отдаётся. */
  userName?: string | null;
}

/** Посылка для сотрудника — все поля, включая внутреннее примечание. */
export interface StaffParcel {
  id: number;
  track: string;
  clientId: number;
  clientCode: string;
  clientName: string;
  weight: number;
  tariff: number;
  cost: number;
  status: StatusKey;
  description: string | null;
  internalNote: string | null;
  photoUrl: string | null;
  createdAt: string;
  updatedAt: string;
  createdByName?: string | null;
}

export interface StaffParcelDetail extends StaffParcel {
  history: HistoryEntry[];
}

/** Посылка для клиента — без внутреннего примечания и данных о сотрудниках. */
export interface ClientParcel {
  id: number;
  track: string;
  weight: number;
  tariff: number;
  cost: number;
  status: StatusKey;
  description: string | null;
  photoUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ClientParcelDetail extends ClientParcel {
  history: HistoryEntry[];
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ClientRow {
  id: number;
  code: string;
  name: string;
  phone: string | null;
  createdAt: string;
  parcelCount: number;
  costTotal: number;
  activeCount: number;
  hasAccount: boolean;
}

export interface NotificationItem {
  id: number;
  parcelId: number | null;
  track: string | null;
  title: string;
  body: string;
  readAt: string | null;
  createdAt: string;
  clientCode?: string;
  clientName?: string;
}

export interface ActivityItem {
  id: number;
  action: string;
  entity: string | null;
  entityId: number | null;
  summary: string;
  userName: string | null;
  createdAt: string;
}

export interface StatusChangeItem {
  id: number;
  parcelId: number;
  track: string;
  clientCode: string;
  oldStatus: StatusKey | null;
  newStatus: StatusKey;
  comment: string | null;
  userName: string | null;
  createdAt: string;
}

export interface DashboardData {
  totals: {
    all: number;
    inTransit: number;
    arrived: number;
    ready: number;
    delivered: number;
    costTotal: number;
    weightTotal: number;
    clients: number;
  };
  byStatus: { status: StatusKey; count: number; cost: number; weight: number }[];
  recentParcels: StaffParcel[];
  recentChanges: StatusChangeItem[];
}

export interface AnalyticsData {
  period: { days: number | null; from: string | null };
  totals: { count: number; weight: number; cost: number; avgCost: number; clients: number };
  byStatus: { status: StatusKey; count: number; cost: number; weight: number }[];
  byDay: { date: string; count: number; cost: number }[];
  topClients: { code: string; name: string; count: number; cost: number }[];
}

export interface Settings {
  tariffPerKg: number;
  /** Максимальный размер фото, МБ (из настроек сервера). */
  maxPhotoMb: number;
}
