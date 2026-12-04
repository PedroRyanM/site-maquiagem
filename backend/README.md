# Back-end – Loja de Maquiagens

API REST da loja: catálogo, pedidos, estoque, clientes e relatórios.

Node.js, TypeScript (strict), Express 5, Prisma 6, PostgreSQL 16, Zod, JWT, bcrypt e Vitest.

## Como rodar

Pré-requisitos: Node.js 20+ e Docker (ou um PostgreSQL instalado).

```bash
cd backend
npm install                 # também roda o prisma generate
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
docker compose up -d        # PostgreSQL local
npm run prisma:migrate      # cria as tabelas
npm run prisma:seed         # dados fictícios
npm run dev                 # http://localhost:3333/api
```

Usuários do seed (só desenvolvimento): `admin@loja.local` / `Admin@123` e `operador@loja.local` / `Operador@123`.

## Scripts

| Script                  | O que faz                                   |
| ----------------------- | ------------------------------------------- |
| `npm run dev`           | API em modo watch                           |
| `npm run build`         | Gera o Prisma Client e compila para `dist/` |
| `npm start`             | Roda a versão compilada                     |
| `npm test`              | Testes automatizados                        |
| `npm run test:coverage` | Testes com cobertura                        |
| `npm run lint`          | ESLint                                      |
| `npm run typecheck`     | Checagem de tipos (strict)                  |
| `npm run format`        | Formata com Prettier                        |
| `npm run prisma:studio` | Abre o Prisma Studio                        |

## Estrutura

```
src/
  config/        variáveis de ambiente validadas com Zod
  controllers/   HTTP → serviço
  services/      regras de negócio
  repositories/  acesso ao banco (Prisma)
  interfaces/    contratos dos repositórios
  domain/        precificação, operações de estoque, status do pedido
  exceptions/    erros de domínio
  validators/    schemas Zod
  middlewares/   autenticação, perfis e tratamento de erros
  routes/        rotas da API
  container.ts   injeção de dependência
prisma/          schema, migrations e seed
tests/           testes (Vitest + Supertest)
```
