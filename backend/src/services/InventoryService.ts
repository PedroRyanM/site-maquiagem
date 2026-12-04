import type { StockOperation } from '../domain/stock/StockOperation.js';
import type { MovementType } from '../domain/types.js';
import { NotFoundError, ValidationError } from '../exceptions/index.js';
import type { IStockMovementRepository } from '../interfaces/IInventoryRepositories.js';
import type { IUnitOfWork } from '../interfaces/IUnitOfWork.js';
import type { Paginated } from '../interfaces/pagination.js';
import type { StockMovement } from '../models/Inventory.js';
import type { AuthUser } from '../models/User.js';
import type { ListMovementsQuery, StockMovementInput } from '../validators/inventoryValidators.js';

export class InventoryService {
  constructor(
    private readonly uow: IUnitOfWork,
    private readonly movements: IStockMovementRepository,
    private readonly operations: ReadonlyMap<MovementType, StockOperation>,
  ) {}

  /**
   * Registra uma movimentação manual. Em UMA transação:
   * bloqueia o produto → calcula o novo saldo (polimorfismo) → grava saldo e histórico.
   */
  public move(input: StockMovementInput, actor: AuthUser): Promise<StockMovement> {
    const operation = this.operations.get(input.type);
    if (!operation) throw new ValidationError(`Tipo de movimentação inválido: ${input.type}`);

    return this.uow.run(async (tx) => {
      const [product] = await tx.stock.lockStock([input.productId]);
      if (!product) throw new NotFoundError('Produto', input.productId);

      const result = operation.apply({
        productName: product.name,
        currentStock: product.stock,
        quantity: input.quantity,
        reason: input.reason,
      });

      await tx.stock.setStock(product.id, result.balanceAfter);
      return tx.stockMovements.create({ ...result, productId: product.id, userId: actor.id });
    });
  }

  public history(query: ListMovementsQuery): Promise<Paginated<StockMovement>> {
    return this.movements.findMany(query);
  }
}
