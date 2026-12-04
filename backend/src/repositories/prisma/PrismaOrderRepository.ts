import type { Prisma, PrismaClient } from '@prisma/client';

import { Money } from '../../domain/Money.js';
import type { OrderStatus } from '../../domain/types.js';
import type { IOrderRepository } from '../../interfaces/IOrderRepository.js';
import {
  type PageParams,
  type Paginated,
  paginate,
  toSkipTake,
} from '../../interfaces/pagination.js';
import type { CreateOrderData, Order, OrderFilter } from '../../models/Order.js';

type Db = PrismaClient | Prisma.TransactionClient;

const include = {
  customer: { select: { id: true, name: true, phone: true } },
  createdBy: { select: { id: true, name: true } },
  items: {
    include: { product: { select: { name: true } } },
    orderBy: { product: { name: 'asc' } },
  },
} satisfies Prisma.OrderInclude;

type OrderRow = Prisma.OrderGetPayload<{ include: typeof include }>;

const toOrder = (row: OrderRow): Order => ({
  id: row.id,
  code: row.code,
  channel: row.channel,
  status: row.status,
  paymentMethod: row.paymentMethod,
  total: Number(row.total),
  notes: row.notes,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  confirmedAt: row.confirmedAt,
  customer: row.customer,
  createdBy: row.createdBy,
  items: row.items.map((item) => {
    const unitPrice = Number(item.unitPrice);
    return {
      productId: item.productId,
      productName: item.product.name,
      quantity: item.quantity,
      unitPrice,
      unitCost: Number(item.unitCost),
      subtotal: Money.toReais(Money.toCents(unitPrice) * item.quantity),
    };
  }),
});

export class PrismaOrderRepository implements IOrderRepository {
  constructor(private readonly db: Db) {}

  public async findById(id: string): Promise<Order | null> {
    const row = await this.db.order.findUnique({ where: { id }, include });
    return row && toOrder(row);
  }

  public async findByCode(code: string): Promise<Order | null> {
    const row = await this.db.order.findUnique({ where: { code }, include });
    return row && toOrder(row);
  }

  public async findMany(params: PageParams & OrderFilter): Promise<Paginated<Order>> {
    const where: Prisma.OrderWhereInput = {
      status: params.status,
      channel: params.channel,
      customerId: params.customerId,
      createdAt: { gte: params.from, lte: params.to },
      ...(params.search && {
        OR: [
          { code: { contains: params.search, mode: 'insensitive' } },
          { customer: { name: { contains: params.search, mode: 'insensitive' } } },
        ],
      }),
    };
    const [rows, total] = await Promise.all([
      this.db.order.findMany({
        where,
        include,
        orderBy: { createdAt: 'desc' },
        ...toSkipTake(params),
      }),
      this.db.order.count({ where }),
    ]);
    return paginate(rows.map(toOrder), total, params);
  }

  public async create({ items, ...data }: CreateOrderData): Promise<Order> {
    const row = await this.db.order.create({
      data: { ...data, items: { create: items } },
      include,
    });
    return toOrder(row);
  }

  public async changeStatus(id: string, from: OrderStatus, to: OrderStatus): Promise<boolean> {
    const { count } = await this.db.order.updateMany({
      where: { id, status: from },
      data: { status: to, ...(to === 'CONFIRMADO' && { confirmedAt: new Date() }) },
    });
    return count === 1;
  }
}
