import type { OrderStatus } from '../domain/types.js';
import type { CreateOrderData, Order, OrderFilter } from '../models/Order.js';
import type { PageParams, Paginated } from './pagination.js';

export interface IOrderRepository {
  findById(id: string): Promise<Order | null>;
  findByCode(code: string): Promise<Order | null>;
  findMany(params: PageParams & OrderFilter): Promise<Paginated<Order>>;
  create(data: CreateOrderData): Promise<Order>;
  /**
   * Atualiza o status SOMENTE se ele ainda for `from` (UPDATE ... WHERE status = from).
   * Retorna false se outra requisição mudou o pedido antes — evita confirmar duas vezes.
   */
  changeStatus(id: string, from: OrderStatus, to: OrderStatus): Promise<boolean>;
}
