import type {
  ChannelSales,
  DailySales,
  DateRange,
  SalesTotals,
  StatusCount,
  TopProduct,
} from '../models/Report.js';

/** Consultas de agregação (count, sum, groupBy) para os relatórios. */
export interface IReportRepository {
  salesTotals(range: DateRange): Promise<SalesTotals>;
  salesByChannel(range: DateRange): Promise<ChannelSales[]>;
  topProducts(range: DateRange, limit: number): Promise<TopProduct[]>;
  ordersByStatus(range: DateRange): Promise<StatusCount[]>;
  dailySales(range: DateRange): Promise<DailySales[]>;
  countPendingOrders(): Promise<number>;
}
