import { describe, expect, it } from 'vitest';

import { Money } from '../../src/domain/Money.js';
import type { DomainError } from '../../src/exceptions/index.js';
import {
  BusinessRuleError,
  InsufficientStockError,
  NotFoundError,
  ValidationError,
} from '../../src/exceptions/index.js';
import { mapPage, paginate, toSkipTake } from '../../src/interfaces/pagination.js';
import { slugify } from '../../src/utils/slugify.js';

describe('Money', () => {
  it('converte reais em centavos sem erro de ponto flutuante', () => {
    expect(Money.toCents(0.1 + 0.2)).toBe(30);
    expect(Money.toCents('14.50')).toBe(1450);
    expect(Money.toReais(1818)).toBe(18.18);
  });

  it('rejeita valores não numéricos', () => {
    expect(() => Money.toCents('abc')).toThrow(TypeError);
  });
});

describe('Paginação genérica', () => {
  it('calcula total de páginas e skip/take', () => {
    const page = paginate(['a', 'b'], 25, { page: 3, pageSize: 10 });
    expect(page.totalPages).toBe(3);
    expect(toSkipTake({ page: 3, pageSize: 10 })).toEqual({ skip: 20, take: 10 });
  });

  it('lista vazia tem 1 página', () => {
    expect(paginate([], 0, { page: 1, pageSize: 10 }).totalPages).toBe(1);
  });

  it('mapPage transforma os itens mantendo a paginação', () => {
    const page = mapPage(paginate([1, 2], 2, { page: 1, pageSize: 10 }), (n) => String(n * 2));
    expect(page.items).toEqual(['2', '4']);
    expect(page.total).toBe(2);
  });
});

describe('Hierarquia de exceções de domínio', () => {
  it('cada erro carrega status e código próprios', () => {
    const errors: DomainError[] = [
      new ValidationError(),
      new NotFoundError('Produto', 'x'),
      new InsufficientStockError('Batom', 1, 2),
    ];
    expect(errors.map((e) => [e.statusCode, e.code])).toEqual([
      [400, 'VALIDATION_ERROR'],
      [404, 'NOT_FOUND'],
      [422, 'INSUFFICIENT_STOCK'],
    ]);
  });

  it('InsufficientStockError é um BusinessRuleError e um Error', () => {
    const error = new InsufficientStockError('Batom', 1, 2);
    expect(error).toBeInstanceOf(BusinessRuleError);
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('InsufficientStockError');
    expect(error.toJSON().details).toEqual({ productName: 'Batom', available: 1, requested: 2 });
  });
});

describe('slugify', () => {
  it('remove acentos e símbolos', () => {
    expect(slugify('Pó Compacto Translúcido!')).toBe('po-compacto-translucido');
    expect(slugify('  À prova d’água ')).toBe('a-prova-d-agua');
  });
});
