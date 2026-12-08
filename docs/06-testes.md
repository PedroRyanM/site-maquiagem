# Evidências de testes

Data da última execução registrada: 04/12/2026. Para reproduzir: `npm test` dentro de `backend/` e de
`frontend/`, e `npm run test:coverage` dentro de `backend/`.

## Resumo

| Camada                                 | Ferramenta               | Suítes | Testes | Resultado       |
| -------------------------------------- | ------------------------ | -----: | -----: | --------------- |
| Back-end (domínio, serviços, API)      | Vitest + Supertest       |     10 |    109 | ✅ todos passam |
| Front-end (hooks e regras do carrinho) | Vitest + Testing Library |      1 |      9 | ✅ todos passam |

Cobertura do back-end (camadas de domínio, serviços, controllers, middlewares e rotas; os repositórios
Prisma são verificados contra o banco, ver abaixo):

| Statements | Branches | Functions |  Lines |
| ---------: | -------: | --------: | -----: |
|     86,05% |   77,09% |    90,04% | 88,78% |

## O que cada suíte cobre

| Arquivo                                   | Regras e requisitos verificados                                                                 |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `tests/domain/PricingStrategy.test.ts`    | RN07, polimorfismo markup × margem, validações                                                  |
| `tests/domain/StockOperation.test.ts`     | RN08/RN09, entrada/saída/ajuste polimórficos, estoque nunca negativo                            |
| `tests/domain/OrderStatusMachine.test.ts` | RN02 transições válidas/inválidas, efeito no estoque (RN03/RN04)                                |
| `tests/domain/core.test.ts`               | Dinheiro em centavos, paginação genérica, hierarquia de exceções, slug                          |
| `tests/services.unit.test.ts`             | Serviços com dublês (injeção de dependência): login, último admin, troca de senha, estratégias  |
| `tests/auth.test.ts`                      | Login, senha em hash bcrypt, mensagens genéricas, token, perfis (403), RN14                     |
| `tests/catalog.test.ts`                   | CRUD de produtos, RN06, RN11, RN13, N:N de tags, busca/filtros/paginação, vitrine pública       |
| `tests/inventory.test.ts`                 | Movimentações em transação com rollback, histórico, clientes com consentimento e anonimização   |
| `tests/orders.test.ts`                    | RN01, RN03 (transação com rollback se faltar estoque), RN04, RN05, RN10, LGPD no pedido público |
| `tests/reports.test.ts`                   | Agregações (soma, contagem, agrupamento por canal/produto/dia), lucro só para ADMIN, período    |
| `frontend/src/test/base.test.tsx`         | `useForm` (erros por campo, erros da API), `useAsync`, regras do carrinho, formatação           |

Os testes de API sobem o app Express completo (rotas, middlewares, validação, serviços) com repositórios em
memória que implementam as mesmas interfaces dos repositórios Prisma.

## Verificações contra PostgreSQL 16

| Verificação                                                           | Como                      | Resultado                   |
| --------------------------------------------------------------------- | ------------------------- | --------------------------- |
| Migration inicial cria as 10 tabelas, índices, FKs e CHECK de estoque | `psql -f migration.sql`   | ✅                          |
| Consultas SQL dos relatórios (totais, mais vendidos, vendas por dia)  | dados de teste via `psql` | ✅ valores conferidos à mão |
| `SELECT ... FOR UPDATE` do bloqueio de estoque                        | `psql`                    | ✅                          |
| Backup (`pg_dump`) e restauração (`pg_restore`)                       | banco local → banco novo  | ✅ dados restaurados        |
| `prisma migrate deploy`, `migrate diff` (schema × migrations) e seed  | banco local limpo         | ✅                          |

## Testes de interface (navegador)

Executados com Playwright (Chromium) contra o front-end e a API, em 1280px e 390px (celular):

| Fluxo                                                                                    | Resultado |
| ---------------------------------------------------------------------------------------- | --------- |
| Vitrine: filtro pela paleta de categorias, busca, ordenação, paginação, produto esgotado | ✅        |
| Sacola: adicionar, alterar quantidade, total (R$ 72,08 conferido)                        | ✅        |
| Pedido: mensagens de erro por campo, aviso de privacidade obrigatório, recibo com código | ✅        |
| Painel: login, rotas protegidas por perfil (OPERADOR redirecionado de telas de ADMIN)    | ✅        |
| Cadastrar produto (preço sugerido), entrada de estoque, saída maior que o saldo (erro)   | ✅        |
| Confirmar pedido (baixa de estoque), lançar pedido do WhatsApp, anonimizar cliente       | ✅        |
| Resumo com período e lucro só para ADMIN                                                 | ✅        |

Durante esses testes foram encontrados e corrigidos dois defeitos:

1. Ao enviar o pedido, a sacola esvaziava antes do redirecionamento e a tela mostrava "sacola vazia"
   em vez do recibo (corrigido em `feat: criar vitrine pública...`).
2. As datas do relatório eram lidas em UTC, e as vendas do dia não apareciam no horário de Brasília
   (`fix: interpretar datas dos filtros no fuso local...`, com teste automatizado).

A validação com a parceira foi feita na oficina de capacitação de 04/12/2026. As capturas de tela do Anexo I do relatório usam somente dados fictícios.
