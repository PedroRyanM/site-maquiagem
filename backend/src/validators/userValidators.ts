import { z } from 'zod';

import { ROLES } from '../domain/types.js';
import { booleanQuery, nameSchema, pageQuerySchema } from './common.js';

export const emailSchema = z
  .string({ error: 'Informe o e-mail.' })
  .trim()
  .toLowerCase()
  .pipe(z.email('E-mail inválido.'));

/** Senha forte: 8+ caracteres, com letra e número. */
export const passwordSchema = z
  .string({ error: 'Informe a senha.' })
  .min(8, 'A senha deve ter pelo menos 8 caracteres.')
  .max(72, 'A senha deve ter no máximo 72 caracteres.')
  .regex(/[A-Za-z]/, 'A senha deve conter letras.')
  .regex(/\d/, 'A senha deve conter números.');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Informe a senha.'),
});

export const createUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(ROLES).default('OPERADOR'),
});

export const updateUserSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
    role: z.enum(ROLES),
    active: z.boolean(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Nenhum campo para atualizar.');

export const listUsersQuerySchema = pageQuerySchema.extend({
  role: z.enum(ROLES).optional(),
  active: booleanQuery,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
