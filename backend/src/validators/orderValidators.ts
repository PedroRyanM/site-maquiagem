import { z } from 'zod';

import { ORDER_STATUSES, PAYMENT_METHODS, SALES_CHANNELS } from '../domain/types.js';
import { localDateSchema, pageQuerySchema } from './common.js';
import { customerSchema } from './inventoryValidators.js';

const itemsSchema = z
  .array(
    z.object({
      productId: z.uuid('Produto inválido.'),
      quantity: z.coerce
        .number()
        .int('Quantidade inteira.')
        .min(1, 'Mínimo 1 unidade.')
        .max(99, 'Máximo 99 unidades.'),
    }),
  )
  .min(1, 'O pedido precisa de pelo menos um item.')
  .max(30, 'Máximo de 30 itens por pedido.');

const baseOrder = z.object({
  customer: customerSchema,
  items: itemsSchema,
  paymentMethod: z.enum(PAYMENT_METHODS, { error: 'Escolha a forma de pagamento.' }),
  notes: z.string().trim().max(500, 'Máximo de 500 caracteres.').default(''),
});

/** Pedido lançado pela equipe (WhatsApp, Instagram, presencial). */
export const createOrderSchema = baseOrder.extend({
  channel: z.enum(SALES_CHANNELS, { error: 'Informe o canal da venda.' }),
});

/** Pedido enviado pela vitrine: exige aceite do aviso de privacidade (LGPD). */
export const publicOrderSchema = baseOrder.extend({
  privacyConsent: z.literal(true, {
    error: 'É necessário concordar com o aviso de privacidade.',
  }),
});

export const changeStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, { error: 'Status inválido.' }),
});

export const listOrdersQuerySchema = pageQuerySchema.extend({
  status: z.enum(ORDER_STATUSES).optional(),
  channel: z.enum(SALES_CHANNELS).optional(),
  from: localDateSchema.optional(),
  /** inclui o dia inteiro */
  to: localDateSchema
    .transform((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999))
    .optional(),
  customerId: z.uuid().optional(),
});

export const orderCodeParamSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^PED-[A-Z0-9-]{4,20}$/, 'Código inválido.'),
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type PublicOrderInput = z.infer<typeof publicOrderSchema>;
export type ListOrdersQuery = z.infer<typeof listOrdersQuerySchema>;
