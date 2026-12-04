import type { Express } from 'express';
import request from 'supertest';

import { createApp } from '../../src/app.js';
import { type Container, createContainer } from '../../src/container.js';
import { MarkupPricing } from '../../src/domain/pricing/PricingStrategy.js';
import type { Role } from '../../src/domain/types.js';
import { BcryptPasswordHasher } from '../../src/utils/BcryptPasswordHasher.js';
import { JwtTokenService } from '../../src/utils/JwtTokenService.js';
import {
  InMemoryProductRepository,
  InMemoryTaxonomyRepository,
} from './InMemoryCatalogRepositories.js';
import {
  InMemoryCustomerRepository,
  InMemoryStockMovementRepository,
  InMemoryStockWriter,
  InMemoryUnitOfWork,
} from './InMemoryInventoryRepositories.js';
import { InMemoryOrderRepository } from './InMemoryOrderRepository.js';
import { InMemoryReportRepository } from './InMemoryReportRepository.js';
import { InMemoryUserRepository } from './InMemoryUserRepository.js';

export const PASSWORD = 'Senha1234';

export function createMemoryRepositories() {
  // Referência circular: as taxonomias contam produtos e os produtos resolvem taxonomias.
  const holder: { products?: InMemoryProductRepository } = {};
  const rows = () => holder.products?.rows() ?? [];
  const categories = new InMemoryTaxonomyRepository(
    (id) => rows().filter((p) => p.categoryId === id).length,
  );
  const brands = new InMemoryTaxonomyRepository(
    (id) => rows().filter((p) => p.brandId === id).length,
  );
  const tags = new InMemoryTaxonomyRepository(
    (id) => rows().filter((p) => p.tagIds.includes(id)).length,
  );
  const products = new InMemoryProductRepository(categories, brands, tags);
  holder.products = products;
  const users = new InMemoryUserRepository();
  const stockMovements = new InMemoryStockMovementRepository(products, users);
  const customers = new InMemoryCustomerRepository();
  const orders = new InMemoryOrderRepository(products, customers, users);
  customers.countOrders = (id) => orders.all().filter((o) => o.customerId === id).length;
  stockMovements.orderCodeOf = (id) => orders.all().find((o) => o.id === id)?.code ?? null;
  const stock = new InMemoryStockWriter(products);
  const unitOfWork = new InMemoryUnitOfWork({ stock, stockMovements, customers, orders }, [
    products,
    stockMovements,
    customers,
    orders,
  ]);
  return {
    users,
    categories,
    brands,
    tags,
    products,
    stockMovements,
    customers,
    orders,
    reports: new InMemoryReportRepository(orders, products),
    unitOfWork,
  };
}

export type MemoryRepositories = ReturnType<typeof createMemoryRepositories>;

export interface TestContext {
  app: Express;
  container: Container;
  repos: MemoryRepositories;
  tokenFor(role: Role): Promise<string>;
  auth(role: Role): Promise<{ Authorization: string }>;
}

/** App completo (rotas, middlewares, serviços) com repositórios em memória. */
export async function createTestContext(): Promise<TestContext> {
  const repos = createMemoryRepositories();
  const hasher = new BcryptPasswordHasher(4);
  const container = createContainer(repos, {
    hasher,
    tokens: new JwtTokenService('segredo-de-teste-com-mais-de-32-caracteres!!', '1h'),
    pricing: new MarkupPricing(45),
  });
  const app = createApp(container, {
    corsOrigin: 'http://localhost:5173',
    publicOrdersPer15Min: 1000,
  });

  const passwordHash = await hasher.hash(PASSWORD);
  await repos.users.create({
    name: 'Admin',
    email: 'admin@teste.com',
    role: 'ADMIN',
    passwordHash,
  });
  await repos.users.create({
    name: 'Operador',
    email: 'operador@teste.com',
    role: 'OPERADOR',
    passwordHash,
  });

  const tokens = new Map<Role, string>();
  const tokenFor = async (role: Role): Promise<string> => {
    const cached = tokens.get(role);
    if (cached) return cached;
    const email = role === 'ADMIN' ? 'admin@teste.com' : 'operador@teste.com';
    const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
    tokens.set(role, res.body.token as string);
    return res.body.token as string;
  };
  const auth = async (role: Role) => ({ Authorization: `Bearer ${await tokenFor(role)}` });

  return { app, container, repos, tokenFor, auth };
}

/** Cria categoria, marca, tag e um produto com estoque, prontos para os testes. */
export async function seedCatalog(repos: MemoryRepositories) {
  const category = await repos.categories.create({ name: 'Lábios', slug: 'labios' });
  const brand = await repos.brands.create({ name: 'Marca Teste', slug: 'marca-teste' });
  const tag = await repos.tags.create({ name: 'Vegano', slug: 'vegano' });
  const product = await repos.products.create({
    name: 'Batom Matte',
    slug: 'batom-matte',
    description: 'Batom vermelho',
    imageUrl: null,
    costPrice: 10,
    salePrice: 14.5,
    minStock: 2,
    active: true,
    categoryId: category.id,
    brandId: brand.id,
    tagIds: [tag.id],
  });
  repos.products.setStock(product.id, 10);
  return { category, brand, tag, product };
}
