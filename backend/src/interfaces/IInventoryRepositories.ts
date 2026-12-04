import type { CreateCustomerData, Customer, UpdateCustomerData } from '../models/Customer.js';
import type {
  CreateStockMovementData,
  LockedStock,
  StockMovement,
  StockMovementFilter,
} from '../models/Inventory.js';
import type { PageParams, Paginated } from './pagination.js';
import type { IRepository } from './IRepository.js';

export interface IStockMovementRepository {
  create(data: CreateStockMovementData): Promise<StockMovement>;
  findMany(params: PageParams & StockMovementFilter): Promise<Paginated<StockMovement>>;
}

/** Operações de estoque que só fazem sentido dentro de uma transação. */
export interface IStockWriter {
  /**
   * Lê e BLOQUEIA as linhas dos produtos (SELECT ... FOR UPDATE) até o fim da transação.
   * Dois pedidos simultâneos do mesmo produto esperam um pelo outro: nada de estoque negativo.
   */
  lockStock(productIds: string[]): Promise<LockedStock[]>;
  setStock(productId: string, stock: number): Promise<void>;
}

export interface ICustomerRepository extends IRepository<
  Customer,
  CreateCustomerData,
  UpdateCustomerData
> {
  findByPhone(phone: string): Promise<Customer | null>;
}
