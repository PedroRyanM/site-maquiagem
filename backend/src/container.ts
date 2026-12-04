import type { PrismaClient } from '@prisma/client';

import type { Env } from './config/env.js';
import { AuthController } from './controllers/AuthController.js';
import { CustomerController } from './controllers/CustomerController.js';
import { InventoryController } from './controllers/InventoryController.js';
import { OrderController } from './controllers/OrderController.js';
import { ReportController } from './controllers/ReportController.js';
import { ProductController } from './controllers/ProductController.js';
import { TaxonomyController } from './controllers/TaxonomyController.js';
import { UserController } from './controllers/UserController.js';
import { type PricingStrategy, createPricingStrategy } from './domain/pricing/PricingStrategy.js';
import { OrderStatusMachine } from './domain/orders/OrderStatusMachine.js';
import { createStockOperations } from './domain/stock/StockOperation.js';
import type { IProductRepository, ITaxonomyRepository } from './interfaces/ICatalogRepositories.js';
import type {
  ICustomerRepository,
  IStockMovementRepository,
} from './interfaces/IInventoryRepositories.js';
import type { IOrderRepository } from './interfaces/IOrderRepository.js';
import type { IReportRepository } from './interfaces/IReportRepository.js';
import type { IUnitOfWork } from './interfaces/IUnitOfWork.js';
import type { IUserRepository } from './interfaces/IUserRepository.js';
import type { IPasswordHasher, ITokenService } from './interfaces/security.js';
import {
  PrismaCustomerRepository,
  PrismaStockMovementRepository,
} from './repositories/prisma/PrismaInventoryRepositories.js';
import { PrismaOrderRepository } from './repositories/prisma/PrismaOrderRepository.js';
import { PrismaProductRepository } from './repositories/prisma/PrismaProductRepository.js';
import { PrismaReportRepository } from './repositories/prisma/PrismaReportRepository.js';
import {
  PrismaBrandRepository,
  PrismaCategoryRepository,
  PrismaTagRepository,
} from './repositories/prisma/PrismaTaxonomyRepositories.js';
import { PrismaUnitOfWork } from './repositories/prisma/PrismaUnitOfWork.js';
import { PrismaUserRepository } from './repositories/prisma/PrismaUserRepository.js';
import { AuthService } from './services/AuthService.js';
import { CustomerService } from './services/CustomerService.js';
import { InventoryService } from './services/InventoryService.js';
import { OrderService } from './services/OrderService.js';
import { ReportService } from './services/ReportService.js';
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
  stockMovements: IStockMovementRepository;
  customers: ICustomerRepository;
  orders: IOrderRepository;
  reports: IReportRepository;
  unitOfWork: IUnitOfWork;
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
  const stockOperations = createStockOperations();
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
    inventory: new InventoryService(repos.unitOfWork, repos.stockMovements, stockOperations),
    customers: new CustomerService(repos.customers),
    orders: new OrderService(
      repos.orders,
      repos.products,
      repos.unitOfWork,
      new OrderStatusMachine(),
      stockOperations,
    ),
    reports: new ReportService(repos.reports, repos.products),
  };

  const controllers = {
    auth: new AuthController(services.auth),
    users: new UserController(services.users),
    categories: new TaxonomyController(services.categories),
    brands: new TaxonomyController(services.brands),
    tags: new TaxonomyController(services.tags),
    products: new ProductController(services.products),
    inventory: new InventoryController(services.inventory),
    customers: new CustomerController(services.customers),
    orders: new OrderController(services.orders),
    reports: new ReportController(services.reports),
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
      stockMovements: new PrismaStockMovementRepository(prisma),
      customers: new PrismaCustomerRepository(prisma),
      orders: new PrismaOrderRepository(prisma),
      reports: new PrismaReportRepository(prisma, env.APP_TIMEZONE),
      unitOfWork: new PrismaUnitOfWork(prisma),
    },
    {
      hasher: new BcryptPasswordHasher(),
      tokens: new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN),
      pricing: createPricingStrategy(env.PRICING_STRATEGY, env.PRICING_PERCENT),
    },
  );
}
