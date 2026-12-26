// Создаёт файл базы и таблицы (без данных). Повторный запуск безопасен.
import { dbPath } from '../config.ts';
import { migrate } from '../db.ts';

migrate();
console.log(`Схема базы готова: ${dbPath}`);
