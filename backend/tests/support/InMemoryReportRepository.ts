import { Money } from '../../src/domain/Money.js';
import type { IReportRepository } from '../../src/interfaces/IReportRepository.js';
import type {
  ChannelSales,
  DailySales,
  DateRange,
  SalesTotals,
  StatusCount,
  TopProduct,
} from '../../src/models/Report.js';
import type { InMemoryProductRepository } from './InMemoryCatalogRepositories.js';
import type { InMemoryOrderRepository } from './InMemoryOrderRepository.js';

/** Mesmas agregações do PrismaReportRepository, feitas em memória para os testes. */
export class InMemoryReportRepository implements IReportRepository {
  constructor(
    private readonly orders: InMemoryOrderRepository,
    private readonly products: InMemoryProductRepository,
  ) {}

  private sold(range: DateRange) {
    return this.orders
      .all()
      .filter((o) => (o.status === 'CONFIRMADO' || o.status === 'ENTREGUE') && o.confirmedAt)
      .filter((o) => o.confirmedAt! >= range.from && o.confirmedAt! <= range.to);
  }

  public async salesTotals(range: DateRange): Promise<SalesTotals> {
    const orders = this.sold(range);
    const items = orders.flatMap((o) => o.items);
    return {
      orderCount: orders.length,
      revenue: Money.toReais(orders.reduce((s, o) => s + Money.toCents(o.total), 0)),
      itemsSold: items.reduce((s, i) => s + i.quantity, 0),
      cost: Money.toReais(items.reduce((s, i) => s + Money.toCents(i.unitCost) * i.quantity, 0)),
    };
  }

  public async salesByChannel(range: DateRange): Promise<ChannelSales[]> {
    const map = new Map<ChannelSales['channel'], ChannelSales>();
    for (const o of this.sold(range)) {
      const g = map.get(o.channel) ?? { channel: o.channel, orderCount: 0, revenue: 0 };
      g.orderCount += 1;
      g.revenue = Money.toReais(Money.toCents(g.revenue) + Money.toCents(o.total));
      map.set(o.channel, g);
    }
    return [...map.values()].sort((a, b) => b.revenue - a.revenue);
  }

  public async topProducts(range: DateRange, limit: number): Promise<TopProduct[]> {
    const map = new Map<string, TopProduct>();
    for (const item of this.sold(range).flatMap((o) => o.items)) {
      const name = this.products.rows().find((p) => p.id === item.productId)?.name ?? '?';
      const g = map.get(item.productId) ?? {
        productId: item.productId,
        name,
        quantity: 0,
        revenue: 0,
      };
      g.quantity += item.quantity;
      g.revenue = Money.toReais(
        Money.toCents(g.revenue) + Money.toCents(item.unitPrice) * item.quantity,
      );
      map.set(item.productId, g);
    }
    return [...map.values()]
      .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
      .slice(0, limit);
  }

  public async ordersByStatus(range: DateRange): Promise<StatusCount[]> {
    const map = new Map<StatusCount['status'], number>();
    for (const o of this.orders.all()) {
      if (o.createdAt >= range.from && o.createdAt <= range.to) {
        map.set(o.status, (map.get(o.status) ?? 0) + 1);
      }
    }
    return [...map].map(([status, count]) => ({ status, count }));
  }

  public async dailySales(range: DateRange): Promise<DailySales[]> {
    const map = new Map<string, DailySales>();
    for (const o of this.sold(range)) {
      const d = o.confirmedAt!;
      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const g = map.get(date) ?? { date, orderCount: 0, revenue: 0 };
      g.orderCount += 1;
      g.revenue = Money.toReais(Money.toCents(g.revenue) + Money.toCents(o.total));
      map.set(date, g);
    }
    return [...map.values()];
  }

  public async countPendingOrders(): Promise<number> {
    return this.orders.all().filter((o) => o.status === 'PENDENTE').length;
  }
}
