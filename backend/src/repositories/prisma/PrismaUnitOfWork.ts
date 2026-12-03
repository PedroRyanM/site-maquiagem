import type { Prisma, PrismaClient } from '@prisma/client';

import type { IUnitOfWork, TransactionalRepositories } from '../../interfaces/IUnitOfWork.js';
import {
  PrismaCustomerRepository,
  PrismaStockMovementRepository,
  PrismaStockWriter,
} from './PrismaInventoryRepositories.js';
import { PrismaOrderRepository } from './PrismaOrderRepository.js';

/** Cria os repositórios apontando para o cliente da transação (`tx`). */
export function createTransactionalRepositories(
  tx: Prisma.TransactionClient,
): TransactionalRepositories {
  return {
    stock: new PrismaStockWriter(tx),
    stockMovements: new PrismaStockMovementRepository(tx),
    customers: new PrismaCustomerRepository(tx),
    orders: new PrismaOrderRepository(tx),
  };
}

/** Transação interativa do Prisma: rollback automático se `work` lançar erro. */
export class PrismaUnitOfWork implements IUnitOfWork {
  constructor(private readonly prisma: PrismaClient) {}

  public run<T>(work: (repos: TransactionalRepositories) => Promise<T>): Promise<T> {
    return this.prisma.$transaction((tx) => work(createTransactionalRepositories(tx)), {
      timeout: 10_000,
    });
  }
}
