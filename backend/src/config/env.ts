import 'dotenv/config';

import { z } from 'zod';

/**
 * Variáveis de ambiente validadas com Zod na inicialização.
 * Se faltar algo (ex.: JWT_SECRET), a API nem sobe — melhor do que falhar em produção.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET deve ter pelo menos 32 caracteres'),
  JWT_EXPIRES_IN: z.string().default('8h'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  PRICING_STRATEGY: z.enum(['MARKUP', 'MARGIN']).default('MARKUP'),
  PRICING_PERCENT: z.coerce.number().min(0).max(1000).default(45),
  APP_TIMEZONE: z.string().default('America/Sao_Paulo'),
});

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Variáveis de ambiente inválidas:\n${problems.join('\n')}`);
  }
  return parsed.data;
}
