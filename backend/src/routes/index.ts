import { Router } from 'express';

import type { Container } from '../container.js';
import { authenticate, authorize } from '../middlewares/auth.js';

/**
 * Mapa de rotas da API.
 *  - /api/public/*  → vitrine, sem login
 *  - /api/auth/*    → login
 *  - demais         → exigem token; `authorize` restringe por perfil
 */
export function createRouter({ controllers: c, infra }: Container): Router {
  const router = Router();
  const auth = authenticate(infra.tokens);
  const admin = authorize('ADMIN');

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Autenticação
  router.post('/auth/login', c.auth.login);
  router.get('/auth/me', auth, c.auth.me);

  // Usuários (somente ADMIN)
  router.get('/users', auth, admin, c.users.list);
  router.get('/users/:id', auth, admin, c.users.get);
  router.post('/users', auth, admin, c.users.create);
  router.patch('/users/:id', auth, admin, c.users.update);
  router.delete('/users/:id', auth, admin, c.users.deactivate);

  return router;
}
