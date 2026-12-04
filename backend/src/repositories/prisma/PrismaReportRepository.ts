import type { Prisma, PrismaClient } from '@prisma/client';

import type { IReportRepository } from '../../interfaces/IReportRepository.js';
import type {
  ChannelSales,
  DailySales,
  DateRange,
  SalesTotals,
  StatusCount,
  TopProduct,
} from '../../models/Report.js';

const SOLD: Prisma.OrderWhereInput['status'] = { in: ['CONFIRMADO', 'ENTREGUE'] };

const soldIn = (range: DateRange): Prisma.OrderWhereInput => ({
  status: SOLD,
  confirmedAt: { gte: range.from, lte: range.to },
});

/**
 * Relatórios com agregação no banco: `aggregate` (count/sum), `groupBy`
 * e SQL puro (`$queryRaw`) quando a conta envolve mais de uma coluna.
 */
export class PrismaReportRepository implements IReportRepository {
  constructor(
    private readonly prisma: PrismaClient,
    /** fuso usado para agrupar as vendas por dia (o banco guarda em UTC) */
    private readonly timeZone = 'America/Sao_Paulo',
  ) {}

  public async salesTotals(range: DateRange): Promise<SalesTotals> {
    const [orders, items] = await Promise.all([
      // COUNT(*) e SUM(total) dos pedidos vendidos no período
      this.prisma.order.aggregate({
        where: soldIn(range),
        _count: { _all: true },
        _sum: { total: true },
      }),
      // SUM(quantity) e SUM(unit_cost * quantity) dos itens
      this.prisma.$queryRaw<{ items_sold: bigint | null; cost: Prisma.Decimal | null }[]>`
        SELECT SUM(oi.quantity) AS items_sold,
               SUM(oi.unit_cost * oi.quantity) AS cost
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE o.status IN ('CONFIRMADO', 'ENTREGUE')
          AND o.confirmed_at BETWEEN ${range.from} AND ${range.to}`,
    ]);
    const row = items[0];
    return {
      orderCount: orders._count._all,
      revenue: Number(orders._sum.total ?? 0),
      itemsSold: Number(row?.items_sold ?? 0),
      cost: Number(row?.cost ?? 0),
    };
  }

  public async salesByChannel(range: DateRange): Promise<ChannelSales[]> {
    const groups = await this.prisma.order.groupBy({
      by: ['channel'],
      where: soldIn(range),
      _count: { _all: true },
      _sum: { total: true },
      orderBy: { _sum: { total: 'desc' } },
    });
    return groups.map((g) => ({
      channel: g.channel,
      orderCount: g._count._all,
      revenue: Number(g._sum.total ?? 0),
    }));
  }

  public async topProducts(range: DateRange, limit: number): Promise<TopProduct[]> {
    const rows = await this.prisma.$queryRaw<
      { product_id: string; name: string; quantity: bigint; revenue: Prisma.Decimal }[]
    >`
      SELECT p.id AS product_id,
             p.name,
             SUM(oi.quantity) AS quantity,
             SUM(oi.unit_price * oi.quantity) AS revenue
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      JOIN products p ON p.id = oi.product_id
      WHERE o.status IN ('CONFIRMADO', 'ENTREGUE')
        AND o.confirmed_at BETWEEN ${range.from} AND ${range.to}
      GROUP BY p.id, p.name
      ORDER BY quantity DESC, revenue DESC
      LIMIT ${limit}`;
    return rows.map((r) => ({
      productId: r.product_id,
      name: r.name,
      quantity: Number(r.quantity),
      revenue: Number(r.revenue),
    }));
  }

  public async ordersByStatus(range: DateRange): Promise<StatusCount[]> {
    const groups = await this.prisma.order.groupBy({
      by: ['status'],
      where: { createdAt: { gte: range.from, lte: range.to } },
      _count: { _all: true },
    });
    return groups.map((g) => ({ status: g.status, count: g._count._all }));
  }

  public async dailySales(range: DateRange): Promise<DailySales[]> {
    const rows = await this.prisma.$queryRaw<
      { day: string; order_count: bigint; revenue: Prisma.Decimal }[]
    >`
      SELECT to_char(
               date_trunc('day', o.confirmed_at AT TIME ZONE 'UTC' AT TIME ZONE ${this.timeZone}),
               'YYYY-MM-DD'
             ) AS day,
             COUNT(*) AS order_count,
             SUM(o.total) AS revenue
      FROM orders o
      WHERE o.status IN ('CONFIRMADO', 'ENTREGUE')
        AND o.confirmed_at BETWEEN ${range.from} AND ${range.to}
      GROUP BY 1
      ORDER BY 1`;
    return rows.map((r) => ({
      date: r.day,
      orderCount: Number(r.order_count),
      revenue: Number(r.revenue),
    }));
  }

  public countPendingOrders(): Promise<number> {
    return this.prisma.order.count({ where: { status: 'PENDENTE' } });
  }
}
