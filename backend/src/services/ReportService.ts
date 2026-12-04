import { Money } from '../domain/Money.js';
import type { Role } from '../domain/types.js';
import { ValidationError } from '../exceptions/index.js';
import type { IProductRepository } from '../interfaces/ICatalogRepositories.js';
import type { IReportRepository } from '../interfaces/IReportRepository.js';
import type { Dashboard, DailySales, DateRange } from '../models/Report.js';

const DAY = 24 * 60 * 60 * 1000;
const MAX_DAYS = 366;

export class ReportService {
  constructor(
    private readonly reports: IReportRepository,
    private readonly products: IProductRepository,
  ) {}

  /** Período padrão: últimos 30 dias, até o fim de hoje. */
  public static resolveRange(from?: Date, to?: Date, now = new Date()): DateRange {
    const end = to ? endOfDay(to) : endOfDay(now);
    const start = from ? startOfDay(from) : startOfDay(new Date(end.getTime() - 29 * DAY));
    if (start > end) throw new ValidationError('A data inicial deve ser anterior à final.');
    if ((end.getTime() - start.getTime()) / DAY > MAX_DAYS) {
      throw new ValidationError('O período máximo do relatório é de 1 ano.');
    }
    return { from: start, to: end };
  }

  /** HU10/HU11: painel com os números do período, calculados por agregação no banco. */
  public async dashboard(range: DateRange, role: Role): Promise<Dashboard> {
    const [totals, byChannel, topProducts, ordersByStatus, daily, pendingOrders, lowStock] =
      await Promise.all([
        this.reports.salesTotals(range),
        this.reports.salesByChannel(range),
        this.reports.topProducts(range, 5),
        this.reports.ordersByStatus(range),
        this.reports.dailySales(range),
        this.reports.countPendingOrders(),
        this.products.countLowStock(),
      ]);

    const revenueCents = Money.toCents(totals.revenue);
    const profitCents = revenueCents - Money.toCents(totals.cost);

    const sales: Dashboard['sales'] = {
      orderCount: totals.orderCount,
      revenue: totals.revenue,
      itemsSold: totals.itemsSold,
      averageTicket:
        totals.orderCount === 0 ? 0 : Money.toReais(Math.round(revenueCents / totals.orderCount)),
    };
    // RN13: lucro e margem só para ADMIN
    if (role === 'ADMIN') {
      sales.estimatedProfit = Money.toReais(profitCents);
      sales.profitMarginPercent =
        revenueCents === 0 ? 0 : Math.round((profitCents / revenueCents) * 10000) / 100;
    }

    return {
      period: { from: toDateKey(range.from), to: toDateKey(range.to) },
      sales,
      byChannel,
      topProducts,
      ordersByStatus,
      daily: fillMissingDays(daily, range),
      pendingOrders,
      lowStockProducts: lowStock,
    };
  }
}

function startOfDay(d: Date): Date {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  return r;
}

function endOfDay(d: Date): Date {
  const r = new Date(d);
  r.setHours(23, 59, 59, 999);
  return r;
}

function toDateKey(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Dias sem venda aparecem com zero, para o gráfico não "pular" datas. */
function fillMissingDays(rows: DailySales[], range: DateRange): DailySales[] {
  const byDate = new Map(rows.map((r) => [r.date, r]));
  const days: DailySales[] = [];
  for (let d = startOfDay(range.from); d <= range.to; d = new Date(d.getTime() + DAY)) {
    const key = toDateKey(d);
    days.push(byDate.get(key) ?? { date: key, orderCount: 0, revenue: 0 });
  }
  return days;
}
