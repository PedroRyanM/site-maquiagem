/**
 * Testes UNITÁRIOS dos serviços com dublês (vi.fn): cada serviço recebe suas
 * dependências pelo construtor, então dá para testar a regra isolada, sem banco nem HTTP.
 */
import { describe, expect, it, vi } from 'vitest';

import { MarginPricing, MarkupPricing } from '../src/domain/pricing/PricingStrategy.js';
import { BusinessRuleError, UnauthorizedError } from '../src/exceptions/index.js';
import type {
  IProductRepository,
  ITaxonomyRepository,
} from '../src/interfaces/ICatalogRepositories.js';
import type { IUserRepository } from '../src/interfaces/IUserRepository.js';
import type { IPasswordHasher, ITokenService } from '../src/interfaces/security.js';
import type { Product } from '../src/models/Catalog.js';
import type { AuthUser, User } from '../src/models/User.js';
import { AuthService } from '../src/services/AuthService.js';
import { ProductService } from '../src/services/ProductService.js';
import { UserService } from '../src/services/UserService.js';

const user = (over: Partial<User> = {}): User => ({
  id: 'u1',
  name: 'Ana',
  email: 'ana@loja.local',
  role: 'ADMIN',
  active: true,
  createdAt: new Date(),
  ...over,
});

function userRepoMock(over: Partial<IUserRepository> = {}): IUserRepository {
  return {
    findById: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(async (_id, data) => user(data as Partial<User>)),
    delete: vi.fn(),
    findByEmailWithPassword: vi.fn(),
    existsByEmail: vi.fn(async () => false),
    countActiveAdmins: vi.fn(async () => 2),
    ...over,
  };
}

const hasher: IPasswordHasher = {
  hash: vi.fn(async (p: string) => `hash(${p})`),
  compare: vi.fn(async (p: string, h: string) => h === `hash(${p})`),
};

const tokens: ITokenService = { sign: vi.fn(() => 'token'), verify: vi.fn() };

describe('AuthService', () => {
  it('assina o token com id, nome e perfil e não devolve o hash', async () => {
    const repo = userRepoMock({
      findByEmailWithPassword: vi.fn(async () => ({ ...user(), passwordHash: 'hash(Senha123)' })),
    });
    const result = await new AuthService(repo, hasher, tokens).login({
      email: 'ana@loja.local',
      password: 'Senha123',
    });
    expect(tokens.sign).toHaveBeenCalledWith({ id: 'u1', name: 'Ana', role: 'ADMIN' });
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('senha errada lança UnauthorizedError', async () => {
    const repo = userRepoMock({
      findByEmailWithPassword: vi.fn(async () => ({ ...user(), passwordHash: 'hash(outra)' })),
    });
    await expect(
      new AuthService(repo, hasher, tokens).login({ email: 'a@a.com', password: 'x' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });
});

describe('UserService', () => {
  const actor: AuthUser = { id: 'u1', name: 'Ana', role: 'ADMIN' };

  it('não deixa o sistema sem administrador ativo', async () => {
    const repo = userRepoMock({
      findById: vi.fn(async () => user({ id: 'u2' })),
      countActiveAdmins: vi.fn(async () => 1),
    });
    await expect(
      new UserService(repo, hasher).update('u2', { role: 'OPERADOR' }, actor),
    ).rejects.toBeInstanceOf(BusinessRuleError);
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('troca de senha grava apenas o hash', async () => {
    const repo = userRepoMock({
      findById: vi.fn(async () => user({ id: 'u2', role: 'OPERADOR' })),
    });
    await new UserService(repo, hasher).update('u2', { password: 'NovaSenha1' }, actor);
    expect(repo.update).toHaveBeenCalledWith('u2', { passwordHash: 'hash(NovaSenha1)' });
  });
});

describe('ProductService com estratégias diferentes (polimorfismo + DI)', () => {
  const taxonomy = { existAll: vi.fn(async () => true) } as unknown as ITaxonomyRepository;
  const products = {
    isSlugTaken: vi.fn(async () => false),
    create: vi.fn(async (data) => ({ ...data, id: 'p1', stock: 0 }) as unknown as Product),
  } as unknown as IProductRepository;
  const input = {
    name: 'Base Líquida',
    description: '',
    imageUrl: null,
    costPrice: 32.9,
    minStock: 0,
    active: true,
    categoryId: 'c',
    brandId: 'b',
    tagIds: [],
  };

  it.each([
    [new MarkupPricing(45), 47.71],
    [new MarginPricing(45), 59.82],
  ])('%s sugere o preço correto', async (strategy, expected) => {
    const service = new ProductService(products, taxonomy, taxonomy, taxonomy, strategy);
    expect(service.suggestPrice(32.9).suggestedPrice).toBe(expected);
    const created = await service.create(input);
    expect(created.salePrice).toBe(expected);
  });

  it('visão pública esconde custo e quantidade exata', () => {
    const service = new ProductService(
      products,
      taxonomy,
      taxonomy,
      taxonomy,
      new MarkupPricing(45),
    );
    const view = service.present(
      {
        ...input,
        id: 'p1',
        slug: 'base',
        salePrice: 47.71,
        stock: 37,
        category: { id: 'c', name: 'Rosto', slug: 'rosto' },
        brand: { id: 'b', name: 'Marca', slug: 'marca' },
        tags: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      'PUBLIC',
    );
    expect(view.costPrice).toBeUndefined();
    expect(view.stock).toBe(1);
    expect(view.available).toBe(true);
  });
});
