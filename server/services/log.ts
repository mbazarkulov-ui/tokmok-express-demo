import { nowIso, run } from '../db.ts';

interface Actor {
  id: number;
  name: string;
}

export type ActivityAction =
  | 'auth.login'
  | 'parcel.create'
  | 'parcel.update'
  | 'parcel.status'
  | 'parcel.deliver'
  | 'parcel.delete'
  | 'client.create'
  | 'client.update'
  | 'settings.update';

export function logActivity(
  actor: Actor | null,
  action: ActivityAction,
  entity: string | null,
  entityId: number | null,
  summary: string,
  at: string = nowIso(),
): void {
  run(
    `INSERT INTO activity_log(user_id, user_name, action, entity, entity_id, summary, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    actor?.id ?? null,
    actor?.name ?? null,
    action,
    entity,
    entityId,
    summary,
    at,
  );
}

export function notifyClient(
  clientId: number,
  parcelId: number | null,
  title: string,
  body: string,
  at: string = nowIso(),
  readAt: string | null = null,
): void {
  run(
    `INSERT INTO notifications(client_id, parcel_id, title, body, read_at, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    clientId,
    parcelId,
    title,
    body,
    readAt,
    at,
  );
}
