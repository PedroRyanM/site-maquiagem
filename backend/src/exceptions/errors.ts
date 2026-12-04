import { DomainError } from './DomainError.js';

/** 400 – dados de entrada inválidos (ex.: falha na validação do Zod). */
export class ValidationError extends DomainError {
  public readonly statusCode = 400;

  constructor(message = 'Dados inválidos.', details?: unknown) {
    super(message, 'VALIDATION_ERROR', details);
  }
}

/** 401 – sem autenticação ou credenciais inválidas. */
export class UnauthorizedError extends DomainError {
  public readonly statusCode = 401;

  constructor(message = 'Não autenticado.') {
    super(message, 'UNAUTHORIZED');
  }
}

/** 403 – autenticado, mas sem permissão para a ação. */
export class ForbiddenError extends DomainError {
  public readonly statusCode = 403;

  constructor(message = 'Você não tem permissão para esta ação.') {
    super(message, 'FORBIDDEN');
  }
}

/** 404 – recurso inexistente. */
export class NotFoundError extends DomainError {
  public readonly statusCode = 404;

  constructor(entity: string, identifier?: string) {
    super(
      identifier ? `${entity} "${identifier}" não encontrado(a).` : `${entity} não encontrado(a).`,
      'NOT_FOUND',
    );
  }
}

/** 409 – conflito com o estado atual (ex.: e-mail ou slug já cadastrado). */
export class ConflictError extends DomainError {
  public readonly statusCode = 409;

  constructor(message: string) {
    super(message, 'CONFLICT');
  }
}

/** 422 – a requisição é válida, mas viola uma regra de negócio. */
export class BusinessRuleError extends DomainError {
  public readonly statusCode = 422;

  constructor(message: string, code = 'BUSINESS_RULE', details?: unknown) {
    super(message, code, details);
  }
}

/** RN03/RN08 – não há saldo suficiente para a saída solicitada. */
export class InsufficientStockError extends BusinessRuleError {
  constructor(productName: string, available: number, requested: number) {
    super(
      `Estoque insuficiente para "${productName}": disponível ${available}, solicitado ${requested}.`,
      'INSUFFICIENT_STOCK',
      { productName, available, requested },
    );
  }
}

/** RN02 – transição de status de pedido não permitida. */
export class InvalidStatusTransitionError extends BusinessRuleError {
  constructor(from: string, to: string) {
    super(`Não é possível mudar o pedido de ${from} para ${to}.`, 'INVALID_STATUS_TRANSITION', {
      from,
      to,
    });
  }
}
