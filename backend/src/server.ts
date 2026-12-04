import { PrismaClient } from '@prisma/client';

import { createApp } from './app.js';
import { loadEnv } from './config/env.js';
import { createPrismaContainer } from './container.js';

const env = loadEnv();
// Datas dos relatórios no horário de Brasília, mesmo com o servidor em UTC (Render/Railway).
process.env.TZ = env.APP_TIMEZONE;
const prisma = new PrismaClient();
const app = createApp(createPrismaContainer(prisma, env), {
  corsOrigin: env.CORS_ORIGIN,
  trustProxy: env.NODE_ENV === 'production',
});

const server = app.listen(env.PORT, () => {
  console.info(`API da Loja de Maquiagens em http://localhost:${env.PORT}/api`);
});

async function shutdown(): Promise<void> {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGINT', () => void shutdown());
process.on('SIGTERM', () => void shutdown());
