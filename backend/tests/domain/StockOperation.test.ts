import { describe, expect, it } from 'vitest';

import {
  AdjustmentOperation,
  EntryOperation,
  ExitOperation,
  createStockOperations,
} from '../../src/domain/stock/StockOperation.js';
import { InsufficientStockError, ValidationError } from '../../src/exceptions/index.js';

const base = { productName: 'Batom Matte', currentStock: 10 };

describe('StockOperation (RN08, RN09)', () => {
  it('entrada soma ao saldo', () => {
    const result = new EntryOperation().apply({ ...base, quantity: 5 });
    expect(result).toMatchObject({ type: 'ENTRADA', quantity: 5, balanceAfter: 15 });
  });

  it('saída subtrai do saldo', () => {
    expect(new ExitOperation().apply({ ...base, quantity: 4 }).balanceAfter).toBe(6);
  });

  it('saída maior que o saldo lança InsufficientStockError', () => {
    expect(() => new ExitOperation().apply({ ...base, quantity: 11 })).toThrow(
      InsufficientStockError,
    );
  });

  it('ajuste define o novo saldo e exige motivo', () => {
    const op = new AdjustmentOperation();
    expect(op.apply({ ...base, quantity: 7, reason: 'Contagem mensal' }).balanceAfter).toBe(7);
    expect(op.apply({ ...base, quantity: 0, reason: 'Produto vencido' }).balanceAfter).toBe(0);
    expect(() => op.apply({ ...base, quantity: 7 })).toThrow(ValidationError);
  });

  it('rejeita quantidade zero, negativa ou fracionada em entradas e saídas', () => {
    for (const quantity of [0, -1, 1.5]) {
      expect(() => new EntryOperation().apply({ ...base, quantity })).toThrow(ValidationError);
      expect(() => new ExitOperation().apply({ ...base, quantity })).toThrow(ValidationError);
    }
  });

  it('usa motivo padrão quando não informado', () => {
    expect(new EntryOperation().apply({ ...base, quantity: 1 }).reason).toBe(
      'Entrada de mercadoria',
    );
  });

  it('o mapa de operações resolve cada tipo pela classe correta (polimorfismo)', () => {
    const ops = createStockOperations();
    expect(ops.get('ENTRADA')).toBeInstanceOf(EntryOperation);
    expect(ops.get('SAIDA')).toBeInstanceOf(ExitOperation);
    expect(ops.get('AJUSTE')).toBeInstanceOf(AdjustmentOperation);
  });
});
