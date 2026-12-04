import type {
  ICustomerRepository,
  IStockMovementRepository,
  IStockWriter,
} from '../../src/interfaces/IInventoryRepositories.js';
import type { IUnitOfWork, TransactionalRepositories } from '../../src/interfaces/IUnitOfWork.js';
import type { PageParams, Paginated } from '../../src/interfaces/pagination.js';
import type {
  CreateCustomerData,
  Customer,
  UpdateCustomerData,
} from '../../src/models/Customer.js';
import type {
  CreateStockMovementData,
  LockedStock,
  StockMovement,
  StockMovementFilter,
} from '../../src/models/Inventory.js';
import type { InMemoryProductRepository } from './InMemoryCatalogRepositories.js';
import { InMemoryRepository } from './InMemoryRepository.js';
import type { InMemoryUserRepository } from './InMemoryUserRepository.js';

type MovementRow = CreateStockMovementData & { id: string; createdAt: Date };

export class InMemoryStockMovementRepository
  extends InMemoryRepository<MovementRow>
  implements IStockMovementRepository
{
  /** Resolve o código do pedido (preenchido quando o repositório de pedidos existir). */
  public orderCodeOf: (orderId: string) => string | null = () => null;

  constructor(
    private readonly products: InMemoryProductRepository,
    private readonly users: InMemoryUserRepository,
  ) {
    super();
  }

  private toMovement = (row: MovementRow): StockMovement => {
    const product = this.products.rows().find((p) => p.id === row.productId);
    const user = row.userId ? this.users.all().find((u) => u.id === row.userId) : undefined;
    return {
      id: row.id,
      type: row.type,
      quantity: row.quantity,
      balanceAfter: row.balanceAfter,
      reason: row.reason,
      createdAt: row.createdAt,
      product: { id: row.productId, name: product?.name ?? '?' },
      user: user ? { id: user.id, name: user.name } : null,
      orderCode: row.orderId ? this.orderCodeOf(row.orderId) : null,
    };
  };

  public async create(data: CreateStockMovementData): Promise<StockMovement> {
    return this.toMovement(this.insert({ ...data, createdAt: new Date() }));
  }

  public async findMany(
    params: PageParams & StockMovementFilter,
  ): Promise<Paginated<StockMovement>> {
    const rows = this.all()
      .filter((m) => !params.productId || m.productId === params.productId)
      .filter((m) => !params.type || m.type === params.type)
      .reverse();
    const page = this.page(rows, params);
    return { ...page, items: page.items.map(this.toMovement) };
  }
}

export class InMemoryStockWriter implements IStockWriter {
  constructor(private readonly products: InMemoryProductRepository) {}

  public async lockStock(productIds: string[]): Promise<LockedStock[]> {
    return this.products
      .rows()
      .filter((p) => productIds.includes(p.id))
      .map(({ id, name, stock, active }) => ({ id, name, stock, active }));
  }

  public async setStock(productId: string, stock: number): Promise<void> {
    if (stock < 0) throw new Error('CHECK products_stock_non_negative');
    this.products.setStock(productId, stock);
  }
}

type CustomerRow = Omit<Customer, 'orderCount'>;

export class InMemoryCustomerRepository
  extends InMemoryRepository<CustomerRow>
  implements ICustomerRepository
{
  public countOrders: (customerId: string) => number = () => 0;

  private withCount = (row: CustomerRow): Customer => ({
    ...row,
    orderCount: this.countOrders(row.id),
  });

  public async findById(id: string): Promise<Customer | null> {
    const row = this.find(id);
    return row && this.withCount(row);
  }

  public async findByPhone(phone: string): Promise<Customer | null> {
    const row = this.all().find((c) => c.phone === phone && !c.anonymizedAt);
    return row ? this.withCount(structuredClone(row)) : null;
  }

  public async findMany(params: PageParams): Promise<Paginated<Customer>> {
    const rows = this.all()
      .filter((c) => InMemoryRepository.matches(`${c.name} ${c.phone}`, params.search))
      .sort((a, b) => a.name.localeCompare(b.name));
    const page = this.page(rows, params);
    return { ...page, items: page.items.map(this.withCount) };
  }

  public async create(data: CreateCustomerData): Promise<Customer> {
    return this.withCount(this.insert({ ...data, anonymizedAt: null, createdAt: new Date() }));
  }

  public async update(id: string, data: UpdateCustomerData): Promise<Customer> {
    return this.withCount(this.patch(id, data as Partial<CustomerRow>));
  }
}

/** Simula a transação: guarda um snapshot e restaura tudo se `work` falhar. */
export class InMemoryUnitOfWork implements IUnitOfWork {
  constructor(
    private readonly repos: TransactionalRepositories,
    private readonly stores: InMemoryRepository<{ id: string }>[],
  ) {}

  public async run<T>(work: (repos: TransactionalRepositories) => Promise<T>): Promise<T> {
    const snapshots = this.stores.map((store) => store.snapshot());
    try {
      return await work(this.repos);
    } catch (error) {
      this.stores.forEach((store, i) => store.restore(snapshots[i]!));
      throw error;
    }
  }
}
