import { ValidationError } from '../../exceptions/index.js';

export type PricingStrategyName = 'MARKUP' | 'MARGIN';

/**
 * Padrão Strategy + classe abstrata (RN07).
 *
 * "45% de lucro" pode significar duas contas diferentes. Cada subclasse implementa uma,
 * e o `ProductService` usa apenas o tipo abstrato — trocar a estratégia não muda o serviço.
 */
export abstract class PricingStrategy {
  public abstract readonly name: PricingStrategyName;

  constructor(protected readonly percent: number) {
    if (!Number.isFinite(percent) || percent < 0) {
      throw new ValidationError(
        'O percentual de precificação deve ser um número maior ou igual a 0.',
      );
    }
  }

  /** Preço de venda sugerido, em centavos, a partir do custo em centavos. */
  public suggest(costCents: number): number {
    if (!Number.isInteger(costCents) || costCents < 0) {
      throw new ValidationError('O custo deve ser um valor em centavos maior ou igual a 0.');
    }
    return Math.round(this.calculate(costCents));
  }

  /** Lucro percentual real que um preço representa sobre o custo (para exibir no painel). */
  public static markupOf(costCents: number, saleCents: number): number {
    if (costCents === 0) return 0;
    return Math.round(((saleCents - costCents) / costCents) * 10000) / 100;
  }

  public abstract describe(): string;

  /** Cada subclasse decide a fórmula. */
  protected abstract calculate(costCents: number): number;
}

/** Markup: preço = custo × (1 + p). Ex.: custo R$ 10,00 e 45% → R$ 14,50. */
export class MarkupPricing extends PricingStrategy {
  public readonly name = 'MARKUP' as const;

  public describe(): string {
    return `Markup de ${this.percent}% sobre o custo`;
  }

  protected calculate(costCents: number): number {
    return costCents * (1 + this.percent / 100);
  }
}

/** Margem: preço = custo ÷ (1 − p). Ex.: custo R$ 10,00 e 45% → R$ 18,18 (45% do preço é lucro). */
export class MarginPricing extends PricingStrategy {
  public readonly name = 'MARGIN' as const;

  constructor(percent: number) {
    super(percent);
    if (percent >= 100) {
      throw new ValidationError('A margem deve ser menor que 100%.');
    }
  }

  public describe(): string {
    return `Margem de ${this.percent}% sobre o preço de venda`;
  }

  protected calculate(costCents: number): number {
    return costCents / (1 - this.percent / 100);
  }
}

/** Fábrica usada na injeção de dependência (a escolha vem das variáveis de ambiente). */
export function createPricingStrategy(name: PricingStrategyName, percent: number): PricingStrategy {
  switch (name) {
    case 'MARKUP':
      return new MarkupPricing(percent);
    case 'MARGIN':
      return new MarginPricing(percent);
  }
}
