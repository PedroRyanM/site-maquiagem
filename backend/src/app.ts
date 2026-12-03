import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';

import type { Container } from './container.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { createRouter } from './routes/index.js';

export interface AppOptions {
  corsOrigin: string;
}

/** Cria o app Express sem abrir porta (o server.ts e os testes decidem o que fazer). */
export function createApp(container: Container, options: AppOptions): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: options.corsOrigin.split(',').map((o) => o.trim()),
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  app.use('/api', createRouter(container));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
