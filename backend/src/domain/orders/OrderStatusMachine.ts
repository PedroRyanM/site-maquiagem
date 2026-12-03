import { InvalidStatusTransitionError } from '../../exceptions/index.js';
import type { OrderStatus } from '../types.js';

/** O que acontece com o estoque em cada transição. */
export type StockEffect = 'DECREMENT' | 'RESTOCK' | 'NONE';

/**
 * Máquina de estados do pedido (RN02).
 *
 *   PENDENTE ──► CONFIRMADO ──► ENTREGUE
 *      │              │
 *      └──► CANCELADO ◄┘
 */
export class OrderStatusMachine {
  private static readonly transitions: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
    PENDENTE: ['CONFIRMADO', 'CANCELADO'],
    CONFIRMADO: ['ENTREGUE', 'CANCELADO'],
    ENTREGUE: [],
    CANCELADO: [],
  };

  public canTransition(from: OrderStatus, to: OrderStatus): boolean {
    return OrderStatusMachine.transitions[from].includes(to);
  }

  public nextStatuses(from: OrderStatus): readonly OrderStatus[] {
    return OrderStatusMachine.transitions[from];
  }

  public assertTransition(from: OrderStatus, to: OrderStatus): void {
    if (!this.canTransition(from, to)) throw new InvalidStatusTransitionError(from, to);
  }

  /** RN03: confirmar baixa o estoque. RN04: cancelar um pedido confirmado devolve. */
  public stockEffect(from: OrderStatus, to: OrderStatus): StockEffect {
    if (from === 'PENDENTE' && to === 'CONFIRMADO') return 'DECREMENT';
    if (from === 'CONFIRMADO' && to === 'CANCELADO') return 'RESTOCK';
    return 'NONE';
  }
}
