// Добавляет демо-данные. Уже существующие записи не дублируются.
import { dbPath } from '../config.ts';
import { seed } from '../seed.ts';

const r = await seed();
console.log(`Демо-данные: добавлено пользователей ${r.users}, клиентов ${r.clients}, посылок ${r.parcels}.`);
console.log(`База: ${dbPath}`);
