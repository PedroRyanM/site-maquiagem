import type { OrderStatus, SalesChannel } from '../domain/types.js';

export interface DateRange {
  from: Date;
  to: Date;
}

/** Vendas = pedidos CONFIRMADOS ou ENTREGUES, pela data de confirmação. */
export interface SalesTotals {
  orderCount: number;
  revenue: number;
  cost: number;
  itemsSold: number;
}

export interface ChannelSales {
  channel: SalesChannel;
  orderCount: number;
  revenue: number;
}

export interface TopProduct {
  productId: string;
  name: string;
  quantity: number;
  revenue: number;
}

export interface StatusCount {
  status: OrderStatus;
  count: number;
}

export interface DailySales {
  date: string; // AAAA-MM-DD
  orderCount: number;
  revenue: number;
}

export interface Dashboard {
  period: { from: string; to: string };
  sales: {
    orderCount: number;
    revenue: number;
    itemsSold: number;
    averageTicket: number;
    /** só ADMIN */
    estimatedProfit?: number;
    /** só ADMIN – lucro ÷ faturamento */
    profitMarginPercent?: number;
  };
  byChannel: ChannelSales[];
  topProducts: TopProduct[];
  ordersByStatus: StatusCount[];
  daily: DailySales[];
  pendingOrders: number;
  lowStockProducts: number;
}
