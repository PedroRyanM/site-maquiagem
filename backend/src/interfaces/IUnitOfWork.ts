import type {
  ICustomerRepository,
  IStockMovementRepository,
  IStockWriter,
} from './IInventoryRepositories.js';
import type { IOrderRepository } from './IOrderRepository.js';

/** Repositórios disponíveis DENTRO de uma transação (todos usam a mesma conexão). */
export interface TransactionalRepositories {
  stock: IStockWriter;
  stockMovements: IStockMovementRepository;
  customers: ICustomerRepository;
  orders: IOrderRepository;
}

/**
 * Unit of Work (generics): executa `work` numa transação.
 * Se `work` lançar qualquer erro, TUDO o que ele gravou é desfeito (rollback).
 *
 * Na implementação Prisma vira `prisma.$transaction(async (tx) => ...)`.
 */
export interface IUnitOfWork {
  run<T>(work: (repos: TransactionalRepositories) => Promise<T>): Promise<T>;
}
