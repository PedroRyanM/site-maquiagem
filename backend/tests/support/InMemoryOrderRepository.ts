import { Money } from '../../src/domain/Money.js';
import type { OrderStatus } from '../../src/domain/types.js';
import type { IOrderRepository } from '../../src/interfaces/IOrderRepository.js';
import type { PageParams, Paginated } from '../../src/interfaces/pagination.js';
import type { CreateOrderData, Order, OrderFilter } from '../../src/models/Order.js';
import type { InMemoryProductRepository } from './InMemoryCatalogRepositories.js';
import type { InMemoryCustomerRepository } from './InMemoryInventoryRepositories.js';
import { InMemoryRepository } from './InMemoryRepository.js';
import type { InMemoryUserRepository } from './InMemoryUserRepository.js';

type OrderRow = CreateOrderData & {
  id: string;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
  confirmedAt: Date | null;
};

export class InMemoryOrderRepository
  extends InMemoryRepository<OrderRow>
  implements IOrderRepository
{
  constructor(
    private readonly products: InMemoryProductRepository,
    private readonly customers: InMemoryCustomerRepository,
    private readonly users: InMemoryUserRepository,
  ) {
    super();
  }

  private toOrder = (row: OrderRow): Order => {
    const customer = this.customers.all().find((c) => c.id === row.customerId);
    const user = this.users.all().find((u) => u.id === row.createdById);
    return {
      id: row.id,
      code: row.code,
      channel: row.channel,
      status: row.status,
      paymentMethod: row.paymentMethod,
      total: row.total,
      notes: row.notes,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      confirmedAt: row.confirmedAt,
      customer: { id: row.customerId, name: customer?.name ?? '?', phone: customer?.phone ?? '' },
      createdBy: user ? { id: user.id, name: user.name } : null,
      items: row.items.map((item) => ({
        ...item,
        productName: this.products.rows().find((p) => p.id === item.productId)?.name ?? '?',
        subtotal: Money.toReais(Money.toCents(item.unitPrice) * item.quantity),
      })),
    };
  };

  public async findById(id: string): Promise<Order | null> {
    const row = this.find(id);
    return row && this.toOrder(row);
  }

  public async findByCode(code: string): Promise<Order | null> {
    const row = this.all().find((o) => o.code === code);
    return row ? this.toOrder(structuredClone(row)) : null;
  }

  public async findMany(params: PageParams & OrderFilter): Promise<Paginated<Order>> {
    const rows = this.all()
      .filter((o) => !params.status || o.status === params.status)
      .filter((o) => !params.channel || o.channel === params.channel)
      .filter((o) => !params.customerId || o.customerId === params.customerId)
      .filter((o) => !params.from || o.createdAt >= params.from)
      .filter((o) => !params.to || o.createdAt <= params.to)
      .filter((o) => {
        const name = this.customers.all().find((c) => c.id === o.customerId)?.name ?? '';
        return InMemoryRepository.matches(`${o.code} ${name}`, params.search);
      })
      .reverse();
    const page = this.page(rows, params);
    return { ...page, items: page.items.map(this.toOrder) };
  }

  public async create(data: CreateOrderData): Promise<Order> {
    const now = new Date();
    data.items.forEach((i) => this.products.ordered.add(i.productId));
    return this.toOrder(
      this.insert({
        ...data,
        status: 'PENDENTE',
        createdAt: now,
        updatedAt: now,
        confirmedAt: null,
      }),
    );
  }

  public async changeStatus(id: string, from: OrderStatus, to: OrderStatus): Promise<boolean> {
    const row = this.find(id);
    if (!row || row.status !== from) return false;
    this.patch(id, {
      status: to,
      updatedAt: new Date(),
      ...(to === 'CONFIRMADO' && { confirmedAt: new Date() }),
    });
    return true;
  }
}
