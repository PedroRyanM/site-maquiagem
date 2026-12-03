import type { Express } from 'express';
import request from 'supertest';

import { createApp } from '../../src/app.js';
import { type Container, createContainer } from '../../src/container.js';
import type { Role } from '../../src/domain/types.js';
import { BcryptPasswordHasher } from '../../src/utils/BcryptPasswordHasher.js';
import { JwtTokenService } from '../../src/utils/JwtTokenService.js';
import { InMemoryUserRepository } from './InMemoryUserRepository.js';

export const PASSWORD = 'Senha1234';

export interface TestContext {
  app: Express;
  container: Container;
  repos: { users: InMemoryUserRepository };
  tokenFor(role: Role): Promise<string>;
}

/** App completo (rotas, middlewares, serviços) com repositórios em memória. */
export async function createTestContext(): Promise<TestContext> {
  const repos = { users: new InMemoryUserRepository() };
  const hasher = new BcryptPasswordHasher(4);
  const container = createContainer(repos, {
    hasher,
    tokens: new JwtTokenService('segredo-de-teste-com-mais-de-32-caracteres!!', '1h'),
  });
  const app = createApp(container, { corsOrigin: 'http://localhost:5173' });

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

  const tokenFor = async (role: Role): Promise<string> => {
    const email = role === 'ADMIN' ? 'admin@teste.com' : 'operador@teste.com';
    const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
    return res.body.token as string;
  };

  return { app, container, repos, tokenFor };
}
