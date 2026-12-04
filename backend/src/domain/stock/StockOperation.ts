import { InsufficientStockError, ValidationError } from '../../exceptions/index.js';
import type { MovementType } from '../types.js';

export interface StockOperationInput {
  productName: string;
  currentStock: number;
  quantity: number;
  reason?: string;
}

export interface StockOperationResult {
  type: MovementType;
  quantity: number;
  balanceAfter: number;
  reason: string;
}

/**
 * Template Method + polimorfismo (RN08 e RN09).
 *
 * `apply` define o algoritmo comum (validar → calcular → garantir saldo ≥ 0) e cada
 * subclasse decide apenas como o saldo muda. O `InventoryService` guarda um
 * `Map<MovementType, StockOperation>` e chama `apply` sem saber qual operação é.
 */
export abstract class StockOperation {
  public abstract readonly type: MovementType;

  public apply(input: StockOperationInput): StockOperationResult {
    this.validate(input);
    const balanceAfter = this.compute(input.currentStock, input.quantity);
    if (balanceAfter < 0) {
      throw new InsufficientStockError(input.productName, input.currentStock, input.quantity);
    }
    return {
      type: this.type,
      quantity: input.quantity,
      balanceAfter,
      reason: input.reason?.trim() || this.defaultReason(),
    };
  }

  protected validate(input: StockOperationInput): void {
    if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
      throw new ValidationError('A quantidade deve ser um número inteiro maior que zero.');
    }
  }

  protected abstract compute(current: number, quantity: number): number;

  protected abstract defaultReason(): string;
}

/** Entrada de mercadoria (compra, devolução). */
export class EntryOperation extends StockOperation {
  public readonly type = 'ENTRADA' as const;

  protected compute(current: number, quantity: number): number {
    return current + quantity;
  }

  protected defaultReason(): string {
    return 'Entrada de mercadoria';
  }
}

/** Saída de mercadoria (venda, perda). Não pode deixar o saldo negativo. */
export class ExitOperation extends StockOperation {
  public readonly type = 'SAIDA' as const;

  protected compute(current: number, quantity: number): number {
    return current - quantity;
  }

  protected defaultReason(): string {
    return 'Saída de mercadoria';
  }
}

/**
 * Ajuste de inventário: a quantidade informada é o NOVO saldo contado.
 * Aceita zero e exige motivo (RN09).
 */
export class AdjustmentOperation extends StockOperation {
  public readonly type = 'AJUSTE' as const;

  protected override validate(input: StockOperationInput): void {
    if (!Number.isInteger(input.quantity) || input.quantity < 0) {
      throw new ValidationError(
        'O saldo ajustado deve ser um número inteiro maior ou igual a zero.',
      );
    }
    if (!input.reason || input.reason.trim().length < 3) {
      throw new ValidationError('Informe o motivo do ajuste de estoque.');
    }
  }

  protected compute(_current: number, quantity: number): number {
    return quantity;
  }

  protected defaultReason(): string {
    return 'Ajuste de inventário';
  }
}

export function createStockOperations(): ReadonlyMap<MovementType, StockOperation> {
  const operations: StockOperation[] = [
    new EntryOperation(),
    new ExitOperation(),
    new AdjustmentOperation(),
  ];
  return new Map(operations.map((op) => [op.type, op]));
}
