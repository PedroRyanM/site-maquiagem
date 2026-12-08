# API REST – referência

Base: `http://localhost:3333/api` (em produção: endereço da API + `/api`).

Autenticação: `Authorization: Bearer <token>` (obtido em `POST /auth/login`).
Erros sempre no formato `{ "error": { "code", "message", "details?" } }`.

Listagens aceitam `?page=1&pageSize=10&search=texto` e devolvem
`{ items, page, pageSize, total, totalPages }` (tipo genérico `Paginated<T>`).

## Públicas (sem login)

| Método | Rota                     | Descrição                                                               |
| ------ | ------------------------ | ----------------------------------------------------------------------- |
| GET    | `/health`                | Verificação de saúde                                                    |
| GET    | `/public/products`       | Vitrine: busca, `categorySlug`, `brandId`, `tagId`, `sort`              |
| GET    | `/public/products/:slug` | Detalhe do produto (sem custo)                                          |
| GET    | `/public/categories`     | Categorias com contagem de produtos                                     |
| GET    | `/public/brands`         | Marcas                                                                  |
| GET    | `/public/tags`           | Tags                                                                    |
| POST   | `/public/orders`         | Envia pedido (exige `privacyConsent: true`); limite de 20/15 min por IP |
| GET    | `/public/orders/:code`   | Recibo do pedido (sem dados pessoais)                                   |

## Autenticação

| Método | Rota          | Perfil | Descrição              |
| ------ | ------------- | ------ | ---------------------- |
| POST   | `/auth/login` | –      | Login (e-mail e senha) |
| GET    | `/auth/me`    | logado | Usuário atual          |

## Painel

| Método          | Rota                              | Perfil          | Descrição                                       |
| --------------- | --------------------------------- | --------------- | ----------------------------------------------- |
| GET             | `/reports/dashboard?from&to`      | ADMIN, OPERADOR | Indicadores (lucro/margem só ADMIN)             |
| GET             | `/products`                       | ADMIN, OPERADOR | Lista com filtros (`lowStock`, `available`...)  |
| GET             | `/products/:id`                   | ADMIN, OPERADOR | Detalhe (custo só ADMIN)                        |
| GET             | `/products/price-suggestion?cost` | ADMIN           | Preço sugerido pela estratégia                  |
| POST            | `/products`                       | ADMIN           | Cadastrar                                       |
| PATCH           | `/products/:id`                   | ADMIN           | Alterar                                         |
| DELETE          | `/products/:id`                   | ADMIN           | Excluir ou inativar (se já vendido)             |
| GET             | `/categories` `/brands` `/tags`   | ADMIN, OPERADOR | Listas paginadas (`/all` sem paginação)         |
| POST/PUT/DELETE | `/categories/:id` etc.            | ADMIN           | Manutenção das taxonomias                       |
| GET             | `/inventory/movements`            | ADMIN, OPERADOR | Histórico (`productId`, `type`)                 |
| POST            | `/inventory/movements`            | ADMIN, OPERADOR | Entrada, saída ou ajuste                        |
| GET             | `/customers`                      | ADMIN, OPERADOR | Clientes                                        |
| POST            | `/customers`                      | ADMIN, OPERADOR | Cadastrar (exige `consent: true`)               |
| PATCH           | `/customers/:id`                  | ADMIN, OPERADOR | Alterar                                         |
| POST            | `/customers/:id/anonymize`        | ADMIN           | Anonimizar (LGPD)                               |
| DELETE          | `/customers/:id`                  | ADMIN           | Excluir (só sem pedidos)                        |
| GET             | `/orders`                         | ADMIN, OPERADOR | Pedidos (`status`, `channel`, `from`, `to`)     |
| GET             | `/orders/:id`                     | ADMIN, OPERADOR | Detalhe                                         |
| POST            | `/orders`                         | ADMIN, OPERADOR | Lançar pedido (WhatsApp, Instagram, presencial) |
| PATCH           | `/orders/:id/status`              | ADMIN, OPERADOR | Confirmar, entregar ou cancelar                 |
| GET             | `/users`                          | ADMIN           | Usuários                                        |
| POST            | `/users`                          | ADMIN           | Criar                                           |
| PATCH           | `/users/:id`                      | ADMIN           | Alterar perfil, senha, status                   |
| DELETE          | `/users/:id`                      | ADMIN           | Desativar                                       |

## Exemplo: pedido pela vitrine

```http
POST /api/public/orders
Content-Type: application/json

{
  "customer": { "name": "Maria", "phone": "(62) 99999-0000" },
  "items": [{ "productId": "<uuid>", "quantity": 2 }],
  "paymentMethod": "PIX",
  "privacyConsent": true
}
```

Resposta `201`: `{ "code": "PED-261203-4F7K", "status": "PENDENTE", "total": 29, "items": [...] }`.

## Códigos de erro

| HTTP | `code`                      | Quando                                        |
| ---- | --------------------------- | --------------------------------------------- |
| 400  | `VALIDATION_ERROR`          | Campos inválidos (`details` lista cada campo) |
| 401  | `UNAUTHORIZED`              | Sem login ou token expirado                   |
| 403  | `FORBIDDEN`                 | Perfil sem permissão                          |
| 404  | `NOT_FOUND`                 | Registro ou rota inexistente                  |
| 409  | `CONFLICT`                  | Duplicidade ou pedido alterado ao mesmo tempo |
| 422  | `INSUFFICIENT_STOCK`        | Estoque insuficiente                          |
| 422  | `INVALID_STATUS_TRANSITION` | Mudança de status não permitida               |
| 422  | `PRICE_BELOW_COST`          | Preço de venda menor que o custo              |
| 422  | `BUSINESS_RULE`             | Outras regras de negócio                      |
| 429  | `TOO_MANY_REQUESTS`         | Muitos pedidos públicos do mesmo IP           |
