import type { z } from 'zod';

import { ValidationError } from '../exceptions/index.js';

/**
 * Valida dados de entrada com um schema Zod e devolve o valor já tipado (generics).
 * Em caso de erro lança `ValidationError` com a lista de campos inválidos,
 * que o front usa para mostrar a mensagem ao lado de cada campo.
 */
export function validate<S extends z.ZodType>(schema: S, data: unknown): z.infer<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const fields = result.error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    throw new ValidationError('Verifique os campos destacados.', fields);
  }
  return result.data;
}
