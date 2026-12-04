import { z } from 'zod';

import { MOVEMENT_TYPES } from '../domain/types.js';
import { nameSchema, pageQuerySchema } from './common.js';

export const stockMovementSchema = z.object({
  productId: z.uuid('Selecione um produto.'),
  type: z.enum(MOVEMENT_TYPES, { error: 'Tipo deve ser ENTRADA, SAIDA ou AJUSTE.' }),
  quantity: z.coerce.number().int('Use um número inteiro.').min(0).max(100_000),
  reason: z.string().trim().max(200).optional(),
});

export const listMovementsQuerySchema = pageQuerySchema.extend({
  productId: z.uuid().optional(),
  type: z.enum(MOVEMENT_TYPES).optional(),
});

/** Telefone brasileiro com DDD: guardamos só os dígitos (10 ou 11). */
export const phoneSchema = z
  .string({ error: 'Informe o telefone.' })
  .transform((v) => v.replace(/\D/g, ''))
  .pipe(z.string().regex(/^\d{10,11}$/, 'Telefone inválido. Use DDD + número.'));

export const customerSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  email: z
    .union([z.string().trim().toLowerCase().pipe(z.email('E-mail inválido.')), z.literal('')])
    .nullish()
    .transform((v) => v || null),
});

/** Cadastro pelo painel: a equipe confirma que o cliente autorizou o uso dos dados. */
export const createCustomerSchema = customerSchema.extend({
  consent: z.literal(true, { error: 'É preciso o consentimento do cliente (LGPD).' }),
});

export const updateCustomerSchema = customerSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Nenhum campo para atualizar.');

export type StockMovementInput = z.infer<typeof stockMovementSchema>;
export type ListMovementsQuery = z.infer<typeof listMovementsQuerySchema>;
export type CustomerInput = z.infer<typeof customerSchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
