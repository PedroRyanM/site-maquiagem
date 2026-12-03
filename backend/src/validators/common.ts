import { z } from 'zod';

import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../interfaces/pagination.js';

export const idParamSchema = z.object({ id: z.uuid('Identificador inválido.') });

/** Query de listagem: ?page=1&pageSize=10&search=batom */
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
  search: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => (v ? v : undefined)),
});

/** "true"/"false" da query string → boolean */
export const booleanQuery = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true')
  .optional();

export const moneySchema = z.coerce
  .number({ error: 'Informe um valor numérico.' })
  .min(0, 'O valor não pode ser negativo.')
  .max(99_999_999.99, 'Valor muito alto.')
  .refine(
    (v) => Number.isInteger(Math.round(v * 100)) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-6,
    {
      message: 'Use no máximo 2 casas decimais.',
    },
  );

export const nameSchema = z
  .string({ error: 'Campo obrigatório.' })
  .trim()
  .min(2, 'Mínimo de 2 caracteres.')
  .max(120, 'Máximo de 120 caracteres.');
