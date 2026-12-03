import type { MovementType } from '../domain/types.js';

export interface StockMovement {
  id: string;
  type: MovementType;
  quantity: number;
  balanceAfter: number;
  reason: string;
  createdAt: Date;
  product: { id: string; name: string };
  user: { id: string; name: string } | null;
  orderCode: string | null;
}

export interface CreateStockMovementData {
  type: MovementType;
  quantity: number;
  balanceAfter: number;
  reason: string;
  productId: string;
  userId: string | null;
  orderId?: string | null;
}

export interface StockMovementFilter {
  productId?: string;
  type?: MovementType;
}

/** Linha de produto bloqueada para atualização de estoque dentro da transação. */
export interface LockedStock {
  id: string;
  name: string;
  stock: number;
  active: boolean;
}
