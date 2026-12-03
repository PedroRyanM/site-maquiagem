import type { PrismaClient } from '@prisma/client';

import type { Env } from './config/env.js';
import { AuthController } from './controllers/AuthController.js';
import { ProductController } from './controllers/ProductController.js';
import { TaxonomyController } from './controllers/TaxonomyController.js';
import { UserController } from './controllers/UserController.js';
import { type PricingStrategy, createPricingStrategy } from './domain/pricing/PricingStrategy.js';
import type { IProductRepository, ITaxonomyRepository } from './interfaces/ICatalogRepositories.js';
import type { IUserRepository } from './interfaces/IUserRepository.js';
import type { IPasswordHasher, ITokenService } from './interfaces/security.js';
import { PrismaProductRepository } from './repositories/prisma/PrismaProductRepository.js';
import {
  PrismaBrandRepository,
  PrismaCategoryRepository,
  PrismaTagRepository,
} from './repositories/prisma/PrismaTaxonomyRepositories.js';
import { PrismaUserRepository } from './repositories/prisma/PrismaUserRepository.js';
import { AuthService } from './services/AuthService.js';
import { ProductService } from './services/ProductService.js';
import { TaxonomyService } from './services/TaxonomyService.js';
import { UserService } from './services/UserService.js';
import { BcryptPasswordHasher } from './utils/BcryptPasswordHasher.js';
import { JwtTokenService } from './utils/JwtTokenService.js';

/** Todas as implementações de repositório que os serviços recebem. */
export interface Repositories {
  users: IUserRepository;
  categories: ITaxonomyRepository;
  brands: ITaxonomyRepository;
  tags: ITaxonomyRepository;
  products: IProductRepository;
}

export interface Infrastructure {
  hasher: IPasswordHasher;
  tokens: ITokenService;
  pricing: PricingStrategy;
}

/**
 * Composition root: o ÚNICO lugar que sabe quais classes concretas são usadas.
 * Repositórios → serviços → controllers, sempre por construtor (injeção de dependência).
 * Os testes chamam `createContainer` com repositórios em memória.
 */
export function createContainer(repos: Repositories, infra: Infrastructure) {
  const services = {
    auth: new AuthService(repos.users, infra.hasher, infra.tokens),
    users: new UserService(repos.users, infra.hasher),
    categories: new TaxonomyService(repos.categories, 'Categoria'),
    brands: new TaxonomyService(repos.brands, 'Marca'),
    tags: new TaxonomyService(repos.tags, 'Tag'),
    products: new ProductService(
      repos.products,
      repos.categories,
      repos.brands,
      repos.tags,
      infra.pricing,
    ),
  };

  const controllers = {
    auth: new AuthController(services.auth),
    users: new UserController(services.users),
    categories: new TaxonomyController(services.categories),
    brands: new TaxonomyController(services.brands),
    tags: new TaxonomyController(services.tags),
    products: new ProductController(services.products),
  };

  return { repos, infra, services, controllers };
}

export type Container = ReturnType<typeof createContainer>;

/** Monta o container de produção, com Prisma e PostgreSQL. */
export function createPrismaContainer(prisma: PrismaClient, env: Env): Container {
  return createContainer(
    {
      users: new PrismaUserRepository(prisma),
      categories: new PrismaCategoryRepository(prisma),
      brands: new PrismaBrandRepository(prisma),
      tags: new PrismaTagRepository(prisma),
      products: new PrismaProductRepository(prisma),
    },
    {
      hasher: new BcryptPasswordHasher(),
      tokens: new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN),
      pricing: createPricingStrategy(env.PRICING_STRATEGY, env.PRICING_PERCENT),
    },
  );
}
