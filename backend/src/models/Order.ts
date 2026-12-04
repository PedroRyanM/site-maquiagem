import type { OrderStatus, PaymentMethod, SalesChannel } from '../domain/types.js';

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  /** preço e custo congelados no momento do pedido (RN05) */
  unitPrice: number;
  unitCost: number;
  subtotal: number;
}

export interface Order {
  id: string;
  code: string;
  channel: SalesChannel;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  total: number;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
  confirmedAt: Date | null;
  customer: { id: string; name: string; phone: string };
  createdBy: { id: string; name: string } | null;
  items: OrderItem[];
}

/** Visão devolvida pela API: sem custo para quem não é ADMIN (RN13). */
export type OrderView = Omit<Order, 'items'> & {
  items: (Omit<OrderItem, 'unitCost'> & { unitCost?: number })[];
  nextStatuses: readonly OrderStatus[];
};

/** O que o cliente vê na vitrine após enviar o pedido (sem dados pessoais). */
export interface PublicOrderReceipt {
  code: string;
  status: OrderStatus;
  total: number;
  createdAt: Date;
  items: { productName: string; quantity: number; unitPrice: number; subtotal: number }[];
}

export interface CreateOrderData {
  code: string;
  channel: SalesChannel;
  paymentMethod: PaymentMethod;
  total: number;
  notes: string;
  customerId: string;
  createdById: string | null;
  items: { productId: string; quantity: number; unitPrice: number; unitCost: number }[];
}

export interface OrderFilter {
  status?: OrderStatus;
  channel?: SalesChannel;
  from?: Date;
  to?: Date;
  customerId?: string;
}
