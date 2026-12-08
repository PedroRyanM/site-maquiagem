import { z } from 'zod';

import { booleanQuery, moneySchema, nameSchema, pageQuerySchema } from './common.js';

export const taxonomySchema = z.object({ name: nameSchema.max(60, 'Máximo de 60 caracteres.') });

const productFields = z.object({
  name: nameSchema,
  description: z.string().trim().max(2000, 'Máximo de 2000 caracteres.').default(''),
  /** URL externa (https://...) ou foto guardada no próprio site (/produtos/nome.webp) */
  imageUrl: z
    .union([
      z.url({ protocol: /^https$/, error: 'Informe uma URL https:// ou um caminho /produtos/...' }),
      z.string().regex(/^\/produtos\/[a-z0-9-]+\.(webp|jpe?g|png)$/, 'Caminho de foto inválido.'),
      z.literal(''),
    ])
    .nullish()
    .transform((v) => v || null),
  costPrice: moneySchema,
  /** opcional: se não vier, o sistema usa o preço sugerido pela estratégia */
  salePrice: moneySchema.optional(),
  minStock: z.coerce.number().int('Use um número inteiro.').min(0).max(100_000).default(0),
  active: z.boolean().default(true),
  categoryId: z.uuid('Selecione uma categoria.'),
  brandId: z.uuid('Selecione uma marca.'),
  tagIds: z.array(z.uuid()).max(20).default([]),
});

export const createProductSchema = productFields;

export const updateProductSchema = productFields
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Nenhum campo para atualizar.');

export const listProductsQuerySchema = pageQuerySchema.extend({
  categoryId: z.uuid().optional(),
  categorySlug: z.string().max(80).optional(),
  brandId: z.uuid().optional(),
  tagId: z.uuid().optional(),
  active: booleanQuery,
  available: booleanQuery,
  lowStock: booleanQuery,
  sort: z.enum(['name', 'price_asc', 'price_desc', 'newest']).default('name'),
});

export const priceSuggestionQuerySchema = z.object({ cost: moneySchema });

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type ListProductsQuery = z.infer<typeof listProductsQuerySchema>;
