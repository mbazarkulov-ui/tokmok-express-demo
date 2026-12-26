// Сбрасывает базу к исходным демо-данным: удаляет все записи и загруженные фото.
// Остановите сервер перед запуском.
import { dbPath } from '../config.ts';
import { resetDatabase } from '../seed.ts';

const r = await resetDatabase();
console.log(`База очищена и заполнена заново: пользователей ${r.users}, клиентов ${r.clients}, посылок ${r.parcels}.`);
console.log(`База: ${dbPath}`);
