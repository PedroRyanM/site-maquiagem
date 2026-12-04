# Front-end – Loja de Maquiagens BellaFemme

Vitrine pública e painel da equipe: produtos, sacola, pedido online, pedidos, estoque, clientes e relatórios.

React 19, TypeScript (strict), Vite, React Router 7, Zod e Vitest.

## Como rodar

Pré-requisitos: Node.js 20+ e o back-end rodando (veja `backend/README.md`).

```bash
cd frontend
npm install
cp .env.example .env        # PowerShell: Copy-Item .env.example .env
npm run dev                 # http://localhost:5173
```

No `.env`, use `VITE_STORE_NAME=BellaFemme` para mostrar o nome da loja.

A área da equipe fica em `/entrar`. Usuários do seed (só desenvolvimento): `admin@loja.local` / `Admin@123` e `operador@loja.local` / `Operador@123`.

## Scripts

| Script                 | O que faz                                  |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | servidor de desenvolvimento                |
| `npm run build`        | checa os tipos e gera a versão de produção |
| `npm run typecheck`    | checagem de tipos                          |
| `npm run lint`         | ESLint                                     |
| `npm test`             | testes com Vitest                          |
| `npm run format:check` | confere a formatação com Prettier          |

## Telas

| Rota                  | Tela                            |
| --------------------- | ------------------------------- |
| `/`                   | vitrine com busca e filtros     |
| `/produto/:slug`      | página do produto               |
| `/sacola` e `/pedido` | sacola e envio do pedido (LGPD) |
| `/pedido/:codigo`     | recibo do pedido                |
| `/entrar`             | login da equipe                 |
| `/painel`             | resumo de vendas                |
| `/painel/pedidos`     | pedidos                         |
| `/painel/produtos`    | produtos e cadastro             |
| `/painel/estoque`     | movimentação de estoque         |
| `/painel/clientes`    | clientes (consentimento e LGPD) |

As imagens da marca ficam em `public/marca/` e as fotos dos produtos em `public/produtos/`.
