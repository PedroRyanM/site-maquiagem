import { Prisma, type PrismaClient } from '@prisma/client';

import type {
  ICustomerRepository,
  IStockMovementRepository,
  IStockWriter,
} from '../../interfaces/IInventoryRepositories.js';
import {
  type PageParams,
  type Paginated,
  paginate,
  toSkipTake,
} from '../../interfaces/pagination.js';
import type { CreateCustomerData, Customer, UpdateCustomerData } from '../../models/Customer.js';
import type {
  CreateStockMovementData,
  LockedStock,
  StockMovement,
  StockMovementFilter,
} from '../../models/Inventory.js';

type Db = PrismaClient | Prisma.TransactionClient;

const movementInclude = {
  product: { select: { id: true, name: true } },
  user: { select: { id: true, name: true } },
  order: { select: { code: true } },
} satisfies Prisma.StockMovementInclude;

type MovementRow = Prisma.StockMovementGetPayload<{ include: typeof movementInclude }>;

const toMovement = ({
  order,
  productId: _p,
  userId: _u,
  orderId: _o,
  ...row
}: MovementRow): StockMovement => ({
  ...row,
  orderCode: order?.code ?? null,
});

export class PrismaStockMovementRepository implements IStockMovementRepository {
  constructor(private readonly db: Db) {}

  public async create(data: CreateStockMovementData): Promise<StockMovement> {
    return toMovement(await this.db.stockMovement.create({ data, include: movementInclude }));
  }

  public async findMany(
    params: PageParams & StockMovementFilter,
  ): Promise<Paginated<StockMovement>> {
    const where: Prisma.StockMovementWhereInput = {
      productId: params.productId,
      type: params.type,
      ...(params.search && {
        OR: [
          { product: { name: { contains: params.search, mode: 'insensitive' } } },
          { reason: { contains: params.search, mode: 'insensitive' } },
        ],
      }),
    };
    const [rows, total] = await Promise.all([
      this.db.stockMovement.findMany({
        where,
        include: movementInclude,
        orderBy: { createdAt: 'desc' },
        ...toSkipTake(params),
      }),
      this.db.stockMovement.count({ where }),
    ]);
    return paginate(rows.map(toMovement), total, params);
  }
}

export class PrismaStockWriter implements IStockWriter {
  constructor(private readonly db: Db) {}

  public async lockStock(productIds: string[]): Promise<LockedStock[]> {
    if (productIds.length === 0) return [];
    // ORDER BY id: todas as transações bloqueiam na mesma ordem → evita deadlock.
    return this.db.$queryRaw<LockedStock[]>`
      SELECT id, name, stock, active
      FROM products
      WHERE id IN (${Prisma.join(productIds)})
      ORDER BY id
      FOR UPDATE`;
  }

  public async setStock(productId: string, stock: number): Promise<void> {
    await this.db.product.update({ where: { id: productId }, data: { stock } });
  }
}

const customerInclude = { _count: { select: { orders: true } } } satisfies Prisma.CustomerInclude;
type CustomerRow = Prisma.CustomerGetPayload<{ include: typeof customerInclude }>;
const toCustomer = ({ _count, ...row }: CustomerRow): Customer => ({
  ...row,
  orderCount: _count.orders,
});

export class PrismaCustomerRepository implements ICustomerRepository {
  constructor(private readonly db: Db) {}

  public async findById(id: string): Promise<Customer | null> {
    const row = await this.db.customer.findUnique({ where: { id }, include: customerInclude });
    return row && toCustomer(row);
  }

  public async findByPhone(phone: string): Promise<Customer | null> {
    const row = await this.db.customer.findFirst({
      where: { phone, anonymizedAt: null },
      include: customerInclude,
    });
    return row && toCustomer(row);
  }

  public async findMany(params: PageParams): Promise<Paginated<Customer>> {
    const where: Prisma.CustomerWhereInput = params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: 'insensitive' } },
            { phone: { contains: params.search.replace(/\D/g, '') || params.search } },
          ],
        }
      : {};
    const [rows, total] = await Promise.all([
      this.db.customer.findMany({
        where,
        include: customerInclude,
        orderBy: { name: 'asc' },
        ...toSkipTake(params),
      }),
      this.db.customer.count({ where }),
    ]);
    return paginate(rows.map(toCustomer), total, params);
  }

  public async create(data: CreateCustomerData): Promise<Customer> {
    return toCustomer(await this.db.customer.create({ data, include: customerInclude }));
  }

  public async update(id: string, data: UpdateCustomerData): Promise<Customer> {
    return toCustomer(
      await this.db.customer.update({ where: { id }, data, include: customerInclude }),
    );
  }

  public async delete(id: string): Promise<void> {
    await this.db.customer.delete({ where: { id } });
  }
}
