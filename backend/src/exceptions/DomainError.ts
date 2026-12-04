/**
 * Raiz da hierarquia de erros de domínio.
 *
 * Cada subclasse define o status HTTP e um código estável. O middleware central de erros
 * só conhece `DomainError`: graças ao polimorfismo, ele responde corretamente qualquer
 * subclasse sem precisar de um `if` para cada tipo de erro.
 */
export abstract class DomainError extends Error {
  public abstract readonly statusCode: number;

  protected constructor(
    message: string,
    public readonly code: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
  }

  public toJSON(): { code: string; message: string; details?: unknown } {
    return this.details === undefined
      ? { code: this.code, message: this.message }
      : { code: this.code, message: this.message, details: this.details };
  }
}
