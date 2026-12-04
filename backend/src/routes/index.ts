import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

import type { Container } from '../container.js';
import type { TaxonomyController } from '../controllers/TaxonomyController.js';
import { authenticate, authorize } from '../middlewares/auth.js';

/**
 * Mapa de rotas da API.
 *  - /api/public/*  → vitrine, sem login
 *  - /api/auth/*    → login
 *  - demais         → exigem token; `authorize` restringe por perfil
 */
export interface RouterOptions {
  publicOrdersPer15Min: number;
}

export function createRouter(
  { controllers: c, infra }: Container,
  options: RouterOptions = { publicOrdersPer15Min: 20 },
): Router {
  const router = Router();
  const auth = authenticate(infra.tokens);
  const admin = authorize('ADMIN');
  const staff = authorize('ADMIN', 'OPERADOR');
  // Evita envio em massa de pedidos falsos pela vitrine (por IP).
  const publicOrderLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: options.publicOrdersPer15Min,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'TOO_MANY_REQUESTS', message: 'Muitos pedidos. Tente mais tarde.' } },
  });

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // ---------- Vitrine pública ----------
  router.get('/public/products', c.products.listPublic);
  router.get('/public/products/:slug', c.products.getPublic);
  router.get('/public/categories', c.categories.all);
  router.get('/public/brands', c.brands.all);
  router.get('/public/tags', c.tags.all);
  router.post('/public/orders', publicOrderLimit, c.orders.createPublic);
  router.get('/public/orders/:code', c.orders.receipt);

  // ---------- Autenticação ----------
  router.post('/auth/login', c.auth.login);
  router.get('/auth/me', auth, c.auth.me);

  // ---------- Usuários (ADMIN) ----------
  router.get('/users', auth, admin, c.users.list);
  router.get('/users/:id', auth, admin, c.users.get);
  router.post('/users', auth, admin, c.users.create);
  router.patch('/users/:id', auth, admin, c.users.update);
  router.delete('/users/:id', auth, admin, c.users.deactivate);

  // ---------- Catálogo: leitura para a equipe, escrita só ADMIN ----------
  router.get('/products/price-suggestion', auth, admin, c.products.suggestPrice);
  router.get('/products', auth, staff, c.products.list);
  router.get('/products/:id', auth, staff, c.products.get);
  router.post('/products', auth, admin, c.products.create);
  router.patch('/products/:id', auth, admin, c.products.update);
  router.delete('/products/:id', auth, admin, c.products.remove);

  const taxonomyRoutes = (path: string, ctrl: TaxonomyController) => {
    router.get(`/${path}`, auth, staff, ctrl.list);
    router.get(`/${path}/all`, auth, staff, ctrl.all);
    router.get(`/${path}/:id`, auth, staff, ctrl.get);
    router.post(`/${path}`, auth, admin, ctrl.create);
    router.put(`/${path}/:id`, auth, admin, ctrl.update);
    router.delete(`/${path}/:id`, auth, admin, ctrl.remove);
  };
  taxonomyRoutes('categories', c.categories);
  taxonomyRoutes('brands', c.brands);
  taxonomyRoutes('tags', c.tags);

  // ---------- Estoque ----------
  router.get('/inventory/movements', auth, staff, c.inventory.history);
  router.post('/inventory/movements', auth, staff, c.inventory.move);

  // ---------- Clientes (anonimizar/excluir: só ADMIN) ----------
  router.get('/customers', auth, staff, c.customers.list);
  router.get('/customers/:id', auth, staff, c.customers.get);
  router.post('/customers', auth, staff, c.customers.create);
  router.patch('/customers/:id', auth, staff, c.customers.update);
  // ---------- Relatórios (lucro e margem só aparecem para ADMIN) ----------
  router.get('/reports/dashboard', auth, staff, c.reports.dashboard);

  // ---------- Pedidos ----------
  router.get('/orders', auth, staff, c.orders.list);
  router.get('/orders/:id', auth, staff, c.orders.get);
  router.post('/orders', auth, staff, c.orders.create);
  router.patch('/orders/:id/status', auth, staff, c.orders.changeStatus);

  router.post('/customers/:id/anonymize', auth, admin, c.customers.anonymize);
  router.delete('/customers/:id', auth, admin, c.customers.remove);

  return router;
}
