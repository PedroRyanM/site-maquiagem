/**
 * Utilitários de dinheiro. As regras de negócio trabalham sempre em CENTAVOS (inteiros)
 * para evitar erros de ponto flutuante (ex.: 0.1 + 0.2 !== 0.3).
 * No banco os valores ficam em DECIMAL(10,2).
 */
export const Money = {
  /** Converte reais (number, string ou Decimal do Prisma) para centavos. */
  toCents(value: number | string | { toString(): string }): number {
    const reais = typeof value === 'number' ? value : Number(value.toString());
    if (!Number.isFinite(reais)) throw new TypeError(`Valor monetário inválido: ${String(value)}`);
    return Math.round(reais * 100);
  },

  /** Converte centavos para reais com 2 casas (para gravar e responder na API). */
  toReais(cents: number): number {
    return Math.round(cents) / 100;
  },

  format(cents: number): string {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
      cents / 100,
    );
  },
} as const;
