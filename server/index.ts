import os from 'node:os';
import { config, dbPath } from './config.ts';
import { get, migrate } from './db.ts';
import { seed } from './seed.ts';
import { createApp } from './app.ts';

migrate();
if (!get('SELECT 1 FROM users LIMIT 1')) {
  console.log('База пустая — заполняю демо-данными…');
  await seed();
}

/** Адреса этого компьютера в локальной сети: по ним демо открывается с других компьютеров и телефонов. */
function lanAddresses(): { url: string; name: string }[] {
  const virtual = /vEthernet|WSL|Hyper-V|VirtualBox|VMware|Docker|Loopback|Bluetooth/i;
  const list: { url: string; name: string }[] = [];
  for (const [name, addrs] of Object.entries(os.networkInterfaces())) {
    for (const a of addrs ?? []) {
      if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')) list.push({ url: `http://${a.address}:${config.port}`, name });
    }
  }
  // Виртуальные адаптеры (WSL, Hyper-V, VirtualBox) — в конец: с другого компьютера по ним не зайти.
  return list.sort((x, y) => Number(virtual.test(x.name)) - Number(virtual.test(y.name)));
}

const app = createApp();
// Без указания адреса сервер слушает все сетевые интерфейсы, поэтому доступен и из локальной сети.
const server = app.listen(config.port, () => {
  const lan = lanAddresses();
  console.log(`\nTOKMOK EXPRESS (DEMO) — сервер запущен`);
  console.log(`  На этом компьютере: http://localhost:${config.port}`);
  if (lan.length) {
    console.log(`  С другого компьютера или телефона в этой же сети:`);
    for (const a of lan) console.log(`                      ${a.url}   (${a.name})`);
    console.log(`  Не открывается? Разрешите Node.js в брандмауэре Windows — см. README, «С другого компьютера».`);
  } else {
    console.log(`  Сети нет — открыть можно только на этом компьютере.`);
  }
  console.log(`  База:       ${dbPath}`);
  console.log(`  Фотографии: ${config.uploadDir}\n`);
});

server.on('error', (err: NodeJS.ErrnoException) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Порт ${config.port} занят. Укажите другой: PORT=4400 в файле .env`);
    process.exit(1);
  }
  throw err;
});

const shutdown = () => server.close(() => process.exit(0));
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
