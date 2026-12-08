# Auditoria: requisitos do PDF × sistema

Legenda: ✅ implementado e verificado · ⚠️ implementado, com ressalva · ❌ não feito.
Situação em 04/12/2026.

| Requisito                                                        | Implementado? | Evidência                                                                                                                                                                                                        | Pendência                     |
| ---------------------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| POO com TypeScript (strict, serviços, interfaces de repositório) | ✅            | `strict: true` em `backend/tsconfig.json` e `frontend/tsconfig.app.json`; regras em `backend/src/services/*`; contratos em `backend/src/interfaces/*`                                                            | –                             |
| Classes abstratas/polimorfismo                                   | ✅            | `PricingStrategy` (Markup × Margin), `StockOperation` (Entrada × Saída × Ajuste, _template method_), `DomainError` e subclasses, `CrudService` abstrato                                                          | –                             |
| Generics                                                         | ✅            | `IRepository<T, TCreate, TUpdate, TFilter>`, `Paginated<T>`, `CrudService<T>`, `IUnitOfWork.run<T>`, `validate<S>()`; no front `useAsync<T>`, `usePaginatedList<T>`, `request<T>`                                | –                             |
| Exceções de domínio                                              | ✅            | `backend/src/exceptions/*`; tratadas no `errorHandler` central                                                                                                                                                   | –                             |
| Arquitetura em camadas + DI                                      | ✅            | rotas → `controllers` → `services` → `repositories`; injeção por construtor montada em `backend/src/container.ts`                                                                                                | –                             |
| Validação com Zod                                                | ✅            | `backend/src/validators/*` (API) e esquemas Zod nos formulários do front                                                                                                                                         | –                             |
| Prisma com 5 models                                              | ✅            | 9 models em `backend/prisma/schema.prisma`                                                                                                                                                                       | –                             |
| Relacionamento 1:N                                               | ✅            | Category→Product, Brand→Product, Customer→Order, Order→OrderItem, Product→StockMovement                                                                                                                          | –                             |
| Relacionamento N:N                                               | ✅            | Product↔Tag (tabela implícita `_ProductToTag`); Order↔Product via `OrderItem` com atributos                                                                                                                      | –                             |
| Migrations e seed                                                | ✅            | `backend/prisma/migrations/20261203120000_init`; `backend/prisma/seed.ts` com dados fictícios; verificados num banco limpo: `migrate deploy`, `migrate diff --exit-code` sem diferenças e seed sem erros         | –                             |
| Transação                                                        | ✅            | `PrismaUnitOfWork` (`$transaction`) usado em confirmar/cancelar pedido, movimentar estoque e criar pedido + cliente; `SELECT … FOR UPDATE`; testes de rollback                                                   | –                             |
| Consulta de agregação                                            | ✅            | `PrismaReportRepository`: `aggregate` (count/sum), `groupBy` (canal, status), SQL com `SUM`/`GROUP BY` (mais vendidos, vendas por dia, lucro)                                                                    | –                             |
| React e hooks                                                    | ✅            | componentes funcionais tipados; `useState`, `useEffect`, `useReducer`, `useContext`; hooks próprios `useAsync`, `usePaginatedList`, `useForm`, `useDebounce`; React Router                                       | –                             |
| Formulários com validação e erros                                | ✅            | `useForm` + `Field`: erro abaixo de cada campo, erros 400 da API no campo certo (testado)                                                                                                                        | –                             |
| Busca e paginação                                                | ✅            | vitrine, produtos, pedidos, clientes, estoque, taxonomias e equipe                                                                                                                                               | –                             |
| Autenticação e perfis                                            | ✅            | bcrypt + JWT; perfis ADMIN e OPERADOR com permissões diferentes na API (`authorize`) e no front (`ProtectedRoute`); vitrine sem login                                                                            | –                             |
| Testes automatizados                                             | ✅            | 109 testes no back-end (86% de cobertura) e 9 no front-end; ver `docs/06-testes.md`                                                                                                                              | –                             |
| ESLint e Prettier                                                | ✅            | `eslint.config.js` (back e front, `no-explicit-any` como erro), `.prettierrc.json`; scripts `lint` e `format:check` em cada pasta                                                                                | –                             |
| Responsividade                                                   | ✅            | layouts testados em 390px e 1280px; menu do painel em rolagem horizontal no celular                                                                                                                              | –                             |
| Publicação e backup                                              | ⚠️            | não publicada, por orientação do professor; roteiro em `docs/04-publicacao.md`, `frontend/vercel.json`, `backend/scripts/create-admin.ts`; backup com `pg_dump` testado localmente                               | Publicar quando a loja quiser |
| LGPD                                                             | ✅            | dados mínimos; aviso de privacidade e consentimento obrigatório no pedido público; data do consentimento; anonimização; custo e lucro ocultos para OPERADOR; seed fictício; segredos só em variáveis de ambiente | –                             |

## Requisitos de processo da proposta

| Requisito                                               | Situação                                                                          |
| ------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Repositório Git com histórico por módulo                | ✅ commits no padrão `<type>: <description>`                                      |
| Branches e pull requests revisados por outro integrante | ✅ branches `backend`, `frontend-completo`, `correcoes-backend` e `docs`, com PRs |
| Quadro de tarefas (GitHub Projects)                     | ❌ não usado – histórias em `docs/02-planejamento.md`                             |
| Diagrama de classes e modelo de dados                   | ✅ `docs/02-planejamento.md` (Mermaid)                                            |
| Manual do usuário                                       | ✅ `docs/05-manual-do-usuario.md`                                                 |
| Oficina de capacitação e lista de presença              | ✅ oficina em 04/12/2026, lista assinada no gov.br                                |
| Relatório de extensão                                   | ✅ entregue em PDF; resumo em `docs/07-relatorio-extensao.md`                     |

## Decisões de arquitetura (para a apresentação)

1. **Repositórios por interface + container de DI.** Os serviços não conhecem o Prisma. Isso permite trocar o
   banco e testar todas as regras e rotas com repositórios em memória.
2. **Unit of Work genérico.** `IUnitOfWork.run<T>()` abstrai `prisma.$transaction`; os serviços pedem "faça isto
   numa transação" sem acoplar ao ORM.
3. **Bloqueio pessimista no estoque.** `SELECT … FOR UPDATE` em ordem de `id` + `CHECK (stock >= 0)` no banco:
   dois pedidos simultâneos do mesmo produto não deixam o estoque negativo.
4. **Status com atualização condicional.** `UPDATE … WHERE status = <anterior>` impede confirmar o mesmo pedido
   duas vezes (dois cliques ou duas pessoas).
5. **Dinheiro em centavos.** Cálculos em inteiros, `DECIMAL(10,2)` no banco; evita erros de ponto flutuante.
6. **Preço e custo congelados no item do pedido.** Relatórios de lucro continuam corretos mesmo depois de mudar preços.
7. **Estratégia de preço configurável.** Markup ou margem via variáveis de ambiente, sem mudar código.
