/**
 * Cria (ou reativa) um administrador no banco apontado por DATABASE_URL.
 * Uso: npx tsx backend/scripts/create-admin.ts "Nome" email@dominio.com
 * A senha é pedida no terminal para não ficar no histórico nem no repositório.
 */
import 'dotenv/config';

import { createInterface } from 'node:readline/promises';

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

import { createUserSchema } from '../src/validators/userValidators.js';

async function main(): Promise<void> {
  const [name, email] = process.argv.slice(2);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const password = await rl.question('Senha (8+ caracteres, letras e números): ');
  rl.close();

  const input = createUserSchema.parse({ name, email, password, role: 'ADMIN' });
  const prisma = new PrismaClient();
  try {
    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await prisma.user.upsert({
      where: { email: input.email },
      update: { name: input.name, passwordHash, role: 'ADMIN', active: true },
      create: { name: input.name, email: input.email, passwordHash, role: 'ADMIN' },
    });
    console.info(`Administrador pronto: ${user.email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
