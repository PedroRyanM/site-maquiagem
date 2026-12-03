import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text-summary', 'text', 'html'],
      include: ['src/**'],
      // camadas que só falam com o banco/servidor são verificadas rodando a API com PostgreSQL
      exclude: ['src/repositories/prisma/**', 'src/server.ts', 'src/types/**'],
    },
  },
});
