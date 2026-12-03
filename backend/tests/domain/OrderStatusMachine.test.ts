import { describe, expect, it } from 'vitest';

import { OrderStatusMachine } from '../../src/domain/orders/OrderStatusMachine.js';
import { InvalidStatusTransitionError } from '../../src/exceptions/index.js';

const machine = new OrderStatusMachine();

describe('OrderStatusMachine (RN02)', () => {
  it.each([
    ['PENDENTE', 'CONFIRMADO'],
    ['PENDENTE', 'CANCELADO'],
    ['CONFIRMADO', 'ENTREGUE'],
    ['CONFIRMADO', 'CANCELADO'],
  ] as const)('permite %s → %s', (from, to) => {
    expect(machine.canTransition(from, to)).toBe(true);
    expect(() => machine.assertTransition(from, to)).not.toThrow();
  });

  it.each([
    ['PENDENTE', 'ENTREGUE'],
    ['ENTREGUE', 'CANCELADO'],
    ['CANCELADO', 'PENDENTE'],
    ['CONFIRMADO', 'PENDENTE'],
  ] as const)('bloqueia %s → %s', (from, to) => {
    expect(() => machine.assertTransition(from, to)).toThrow(InvalidStatusTransitionError);
  });

  it('informa o efeito no estoque de cada transição (RN03, RN04)', () => {
    expect(machine.stockEffect('PENDENTE', 'CONFIRMADO')).toBe('DECREMENT');
    expect(machine.stockEffect('CONFIRMADO', 'CANCELADO')).toBe('RESTOCK');
    expect(machine.stockEffect('PENDENTE', 'CANCELADO')).toBe('NONE');
    expect(machine.stockEffect('CONFIRMADO', 'ENTREGUE')).toBe('NONE');
  });

  it('ENTREGUE e CANCELADO são finais', () => {
    expect(machine.nextStatuses('ENTREGUE')).toEqual([]);
    expect(machine.nextStatuses('CANCELADO')).toEqual([]);
  });
});
