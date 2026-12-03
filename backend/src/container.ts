import type { PrismaClient } from '@prisma/client';

import type { Env } from './config/env.js';
import { AuthController } from './controllers/AuthController.js';
import { UserController } from './controllers/UserController.js';
import type { IUserRepository } from './interfaces/IUserRepository.js';
import type { IPasswordHasher, ITokenService } from './interfaces/security.js';
import { PrismaUserRepository } from './repositories/prisma/PrismaUserRepository.js';
import { AuthService } from './services/AuthService.js';
import { UserService } from './services/UserService.js';
import { BcryptPasswordHasher } from './utils/BcryptPasswordHasher.js';
import { JwtTokenService } from './utils/JwtTokenService.js';

/** Todas as implementações de repositório que os serviços recebem. */
export interface Repositories {
  users: IUserRepository;
}

export interface Infrastructure {
  hasher: IPasswordHasher;
  tokens: ITokenService;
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
  };

  const controllers = {
    auth: new AuthController(services.auth),
    users: new UserController(services.users),
  };

  return { repos, infra, services, controllers };
}

export type Container = ReturnType<typeof createContainer>;

/** Monta o container de produção, com Prisma e PostgreSQL. */
export function createPrismaContainer(prisma: PrismaClient, env: Env): Container {
  return createContainer(
    { users: new PrismaUserRepository(prisma) },
    {
      hasher: new BcryptPasswordHasher(),
      tokens: new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN),
    },
  );
}
