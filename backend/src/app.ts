import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';

import type { Container } from './container.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { createRouter } from './routes/index.js';

export interface AppOptions {
  corsOrigin: string;
  publicOrdersPer15Min?: number;
  /** necessário atrás do proxy do Render/Railway para o limite por IP funcionar */
  trustProxy?: boolean;
}

/** Cria o app Express sem abrir porta (o server.ts e os testes decidem o que fazer). */
export function createApp(container: Container, options: AppOptions): Express {
  const app = express();

  app.disable('x-powered-by');
  if (options.trustProxy) app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: options.corsOrigin.split(',').map((o) => o.trim()),
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.use(
    '/api',
    createRouter(container, { publicOrdersPer15Min: options.publicOrdersPer15Min ?? 20 }),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
