import { describe, expect, it } from 'vitest';

import {
  MarginPricing,
  MarkupPricing,
  PricingStrategy,
  createPricingStrategy,
} from '../../src/domain/pricing/PricingStrategy.js';
import { ValidationError } from '../../src/exceptions/index.js';

describe('PricingStrategy (RN07)', () => {
  it('markup de 45%: custo R$ 10,00 sugere R$ 14,50', () => {
    expect(new MarkupPricing(45).suggest(1000)).toBe(1450);
  });

  it('margem de 45%: custo R$ 10,00 sugere R$ 18,18', () => {
    expect(new MarginPricing(45).suggest(1000)).toBe(1818);
  });

  it('é polimórfico: o mesmo código chama fórmulas diferentes', () => {
    const strategies: PricingStrategy[] = [new MarkupPricing(45), new MarginPricing(45)];
    const prices = strategies.map((s) => s.suggest(3290));
    expect(prices).toEqual([4771, 5982]);
  });

  it('a fábrica cria a estratégia pelo nome', () => {
    expect(createPricingStrategy('MARKUP', 45)).toBeInstanceOf(MarkupPricing);
    expect(createPricingStrategy('MARGIN', 30)).toBeInstanceOf(MarginPricing);
  });

  it('rejeita margem de 100% ou mais (divisão por zero)', () => {
    expect(() => new MarginPricing(100)).toThrow(ValidationError);
  });

  it('rejeita percentual negativo e custo inválido', () => {
    expect(() => new MarkupPricing(-1)).toThrow(ValidationError);
    expect(() => new MarkupPricing(45).suggest(-10)).toThrow(ValidationError);
    expect(() => new MarkupPricing(45).suggest(10.5)).toThrow(ValidationError);
  });

  it('calcula o markup real de um preço', () => {
    expect(PricingStrategy.markupOf(1000, 1450)).toBe(45);
    expect(PricingStrategy.markupOf(0, 1000)).toBe(0);
  });
});
