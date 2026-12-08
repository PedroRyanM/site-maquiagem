# Etapa 2 – Planejamento

## 1. Módulos do sistema

| Módulo       | Back-end                                                                  | Front-end                                      |
| ------------ | ------------------------------------------------------------------------- | ---------------------------------------------- |
| `auth`       | login, emissão de JWT, middlewares `authenticate` e `authorize(...roles)` | página de login, `AuthContext`, rota protegida |
| `users`      | CRUD de usuários (só ADMIN)                                               | tela de usuários                               |
| `catalog`    | produtos, marcas, categorias, tags                                        | telas de cadastro e listagem                   |
| `pricing`    | estratégias de precificação (polimorfismo)                                | preço sugerido no formulário de produto        |
| `inventory`  | movimentações de estoque (polimorfismo), alerta de mínimo                 | tela de estoque                                |
| `customers`  | clientes com consentimento e anonimização                                 | tela de clientes                               |
| `orders`     | pedidos, máquina de estados, transações                                   | painel de pedidos                              |
| `reports`    | consultas com agregação                                                   | dashboard                                      |
| `storefront` | rotas públicas (catálogo e envio de pedido)                               | vitrine, produto, carrinho, checkout           |

## 2. Perfis de usuário

| Perfil                    | Quem é                  | Permissões                                                                                           |
| ------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------- |
| **Visitante** (sem login) | cliente final           | ver vitrine, buscar, montar carrinho, enviar pedido                                                  |
| **OPERADOR**              | quem atende os clientes | pedidos, clientes, movimentar estoque, ver produtos (sem custo)                                      |
| **ADMIN**                 | dona(s) do negócio      | tudo do operador + produtos e preços de custo, marcas/categorias/tags, relatórios de lucro, usuários |

## 3. Histórias de usuário

| ID   | Como…     | quero…                                                         | para…                     | Critérios de aceite                                                                                      |
| ---- | --------- | -------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------------------- |
| HU01 | visitante | buscar maquiagens por nome, categoria, marca e tag             | achar o que procuro       | busca parcial sem diferenciar maiúsculas; filtros combinados; 12 por página                              |
| HU02 | visitante | ver detalhes, preço e disponibilidade                          | decidir a compra          | produto esgotado aparece como "Esgotado" e não entra no carrinho                                         |
| HU03 | visitante | enviar meu pedido informando nome e telefone                   | comprar sem criar conta   | aviso de privacidade e consentimento obrigatórios; pedido criado como PENDENTE; código do pedido exibido |
| HU04 | ADMIN     | cadastrar produtos com custo e ver o preço sugerido            | não errar o preço         | preço de venda não pode ser menor que o custo; sugestão pela estratégia configurada                      |
| HU05 | ADMIN     | organizar produtos em categorias, marcas e tags                | facilitar a busca         | produto tem 1 categoria, 1 marca e N tags                                                                |
| HU06 | OPERADOR  | registrar pedidos vindos do WhatsApp, Instagram ou presenciais | centralizar as vendas     | canal obrigatório; itens com quantidade ≥ 1                                                              |
| HU07 | OPERADOR  | confirmar um pedido                                            | dar baixa no estoque      | baixa atômica de todos os itens; falha inteira se faltar estoque em algum                                |
| HU08 | OPERADOR  | cancelar um pedido                                             | corrigir vendas desfeitas | pedido confirmado devolve o estoque; entregue não pode ser cancelado                                     |
| HU09 | OPERADOR  | registrar entradas e ajustes de estoque                        | manter o estoque correto  | histórico com usuário, data e motivo; ajuste exige motivo                                                |
| HU10 | ADMIN     | ver um painel com vendas, lucro, canais e mais vendidos        | tomar decisões            | filtros por período; números vêm de agregações no banco                                                  |
| HU11 | OPERADOR  | ver produtos abaixo do estoque mínimo                          | repor a tempo             | lista e contador no painel                                                                               |
| HU12 | ADMIN     | cadastrar e desativar operadores                               | controlar acessos         | só ADMIN; senha em hash; não pode desativar a si mesmo                                                   |
| HU13 | ADMIN     | anonimizar um cliente a pedido dele                            | cumprir a LGPD            | nome/telefone/e-mail substituídos; pedidos mantidos para relatório                                       |

## 4. Regras de negócio

| ID   | Regra                                                                                                                                                                                                                                                                                   | Onde                       |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| RN01 | Pedido nasce `PENDENTE` e não baixa estoque                                                                                                                                                                                                                                             | `OrderService.create`      |
| RN02 | Transições válidas: PENDENTE→CONFIRMADO/CANCELADO; CONFIRMADO→ENTREGUE/CANCELADO; ENTREGUE e CANCELADO são finais                                                                                                                                                                       | `OrderStatusMachine`       |
| RN03 | Confirmar baixa o estoque de todos os itens em **uma transação**; se qualquer item não tiver saldo, nada é alterado (`InsufficientStockError`)                                                                                                                                          | `OrderService.confirm`     |
| RN04 | Cancelar pedido CONFIRMADO devolve o estoque em transação                                                                                                                                                                                                                               | `OrderService.cancel`      |
| RN05 | Preço e custo do item são congelados no pedido (mudanças futuras de preço não alteram pedidos antigos)                                                                                                                                                                                  | `OrderService.create`      |
| RN06 | Preço de venda ≥ custo                                                                                                                                                                                                                                                                  | `ProductService`           |
| RN07 | Preço sugerido = estratégia de precificação aplicada ao custo, percentual configurável (padrão 45%, informado pelo parceiro). **Markup:** custo × 1,45 (R$ 10 → R$ 14,50). **Margem:** custo ÷ (1 − 0,45) (R$ 10 → R$ 18,18). Qual das duas o parceiro usa será confirmado na validação | `PricingStrategy`          |
| RN08 | Saída/ajuste nunca deixa estoque negativo                                                                                                                                                                                                                                               | `StockOperation`           |
| RN09 | Ajuste de estoque exige motivo                                                                                                                                                                                                                                                          | `AdjustmentOperation`      |
| RN10 | Produto inativo ou sem estoque não pode ser pedido                                                                                                                                                                                                                                      | `OrderService.create`      |
| RN11 | Produto com pedidos não é excluído, só inativado                                                                                                                                                                                                                                        | `ProductService.remove`    |
| RN12 | Cliente só é cadastrado pela vitrine com consentimento registrado (data/hora)                                                                                                                                                                                                           | `CustomerService`          |
| RN13 | Custo e lucro só são visíveis para ADMIN                                                                                                                                                                                                                                                | serialização + `authorize` |
| RN14 | Usuário não pode desativar nem rebaixar a si mesmo                                                                                                                                                                                                                                      | `UserService`              |

## 5. Modelo de dados (Prisma)

9 models — o mínimo exigido é 5.

| Model           | Campos principais                                                                    | Relacionamentos                                          |
| --------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `User`          | id, name, email (único), passwordHash, role (ADMIN/OPERADOR), active                 | 1:N `StockMovement`, 1:N `Order` (criado por)            |
| `Category`      | id, name, slug                                                                       | **1:N** `Product`                                        |
| `Brand`         | id, name                                                                             | **1:N** `Product`                                        |
| `Tag`           | id, name, slug                                                                       | **N:N** `Product`                                        |
| `Product`       | id, name, slug, description, imageUrl, costPrice, salePrice, stock, minStock, active | N:1 Category/Brand; N:N Tag; 1:N OrderItem/StockMovement |
| `Customer`      | id, name, phone, email?, consentAt, anonymizedAt?                                    | 1:N `Order`                                              |
| `Order`         | id, code, channel, status, paymentMethod, total, notes                               | N:1 Customer; 1:N OrderItem                              |
| `OrderItem`     | orderId, productId, quantity, unitPrice, unitCost                                    | **N:N com atributos** entre Order e Product              |
| `StockMovement` | id, type (ENTRADA/SAIDA/AJUSTE), quantity, balanceAfter, reason                      | N:1 Product, User e Order (opcional)                     |

### Diagrama de relacionamentos

```mermaid
erDiagram
    USER ||--o{ STOCK_MOVEMENT : registra
    USER ||--o{ ORDER : cria
    CATEGORY ||--o{ PRODUCT : agrupa
    BRAND ||--o{ PRODUCT : fabrica
    PRODUCT }o--o{ TAG : "classificado por"
    CUSTOMER ||--o{ ORDER : faz
    ORDER ||--|{ ORDER_ITEM : contem
    PRODUCT ||--o{ ORDER_ITEM : "vendido em"
    PRODUCT ||--o{ STOCK_MOVEMENT : movimenta
    ORDER |o--o{ STOCK_MOVEMENT : origina

    USER {
        string id PK
        string email UK
        string passwordHash
        Role role
        boolean active
    }
    CATEGORY {
        string id PK
        string name
        string slug UK
    }
    BRAND {
        string id PK
        string name UK
    }
    TAG {
        string id PK
        string name
        string slug UK
    }
    PRODUCT {
        string id PK
        string name
        string slug UK
        decimal costPrice
        decimal salePrice
        int stock
        int minStock
        boolean active
    }
    CUSTOMER {
        string id PK
        string name
        string phone
        datetime consentAt
        datetime anonymizedAt
    }
    ORDER {
        string id PK
        string code UK
        Channel channel
        OrderStatus status
        PaymentMethod paymentMethod
        decimal total
    }
    ORDER_ITEM {
        string orderId FK
        string productId FK
        int quantity
        decimal unitPrice
        decimal unitCost
    }
    STOCK_MOVEMENT {
        string id PK
        MovementType type
        int quantity
        int balanceAfter
        string reason
    }
```

## 6. Diagrama de classes (back-end)

```mermaid
classDiagram
    direction LR

    class IRepository~T, TCreate, TUpdate~ {
        <<interface>>
        +findById(id) Promise~T | null~
        +findMany(params: PageParams) Promise~Paginated~T~~
        +create(data: TCreate) Promise~T~
        +update(id, data: TUpdate) Promise~T~
        +delete(id) Promise~void~
    }
    class Paginated~T~ {
        +items: T[]
        +page: number
        +pageSize: number
        +total: number
        +totalPages: number
    }
    class IProductRepository { <<interface>> +findBySlug() +findLowStock() }
    class IOrderRepository { <<interface>> +findByCode() }
    class PrismaProductRepository
    class PrismaOrderRepository
    IRepository <|-- IProductRepository
    IRepository <|-- IOrderRepository
    IProductRepository <|.. PrismaProductRepository
    IOrderRepository <|.. PrismaOrderRepository

    class PricingStrategy {
        <<abstract>>
        #percent: number
        +suggest(costCents) number*
        +describe() string*
    }
    class MarkupPricing { +suggest() }
    class MarginPricing { +suggest() }
    PricingStrategy <|-- MarkupPricing
    PricingStrategy <|-- MarginPricing

    class StockOperation {
        <<abstract>>
        +type: MovementType
        +apply(current, qty) number*
        +validate(qty, reason)
    }
    class EntryOperation
    class ExitOperation
    class AdjustmentOperation
    StockOperation <|-- EntryOperation
    StockOperation <|-- ExitOperation
    StockOperation <|-- AdjustmentOperation

    class DomainError { <<abstract>> +statusCode: number +code: string }
    DomainError <|-- NotFoundError
    DomainError <|-- ValidationError
    DomainError <|-- BusinessRuleError
    DomainError <|-- ConflictError
    DomainError <|-- UnauthorizedError
    DomainError <|-- ForbiddenError
    BusinessRuleError <|-- InsufficientStockError
    BusinessRuleError <|-- InvalidStatusTransitionError

    class ProductService { -repo: IProductRepository -pricing: PricingStrategy }
    class OrderService { -orders: IOrderRepository -products: IProductRepository -tx: ITransactionManager }
    class InventoryService { -operations: Map~MovementType, StockOperation~ }
    class AuthService { -users: IUserRepository -hasher: IPasswordHasher -tokens: ITokenService }
    class ReportService { -reports: IReportRepository }
    ProductService --> IProductRepository
    ProductService --> PricingStrategy
    OrderService --> IOrderRepository
    OrderService --> OrderStatusMachine
    InventoryService --> StockOperation

    class ProductController { -service: ProductService }
    ProductController --> ProductService
```

### Onde cada requisito de POO aparece

| Requisito                 | Implementação                                                                                                          |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Classes de serviço        | `ProductService`, `OrderService`, `InventoryService`, `CustomerService`, `AuthService`, `UserService`, `ReportService` |
| Interfaces de repositório | `IRepository<T,…>` + `IProductRepository`, `IOrderRepository` etc.; implementações Prisma e em memória (testes)        |
| Abstrata + polimorfismo   | `PricingStrategy` (markup × margem), `StockOperation` (entrada × saída × ajuste), `DomainError` (hierarquia)           |
| Generics                  | `IRepository<T, TCreate, TUpdate>`, `Paginated<T>`, `PageParams`, helper `validate<T>(schema)`                         |
| Exceções de domínio       | hierarquia `DomainError` tratada no middleware central de erros                                                        |
| Injeção por construtor    | `container.ts` monta repositórios → serviços → controladores                                                           |

## 7. Arquitetura

```
site-maquiagem/
├── backend/
│   ├── prisma/ (schema.prisma, migrations/, seed.ts)
│   ├── src/
│   │   ├── config/        env validado com Zod
│   │   ├── controllers/   HTTP → serviço
│   │   ├── services/      regras de negócio
│   │   ├── repositories/  Prisma + em memória
│   │   ├── interfaces/    contratos (repositórios, hasher, tokens)
│   │   ├── domain/        PricingStrategy, StockOperation, OrderStatusMachine, Money
│   │   ├── exceptions/    DomainError e filhas
│   │   ├── validators/    schemas Zod
│   │   ├── middlewares/   auth, authorize, validate, errorHandler
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── container.ts   injeção de dependência
│   │   ├── app.ts / server.ts
│   └── tests/
├── frontend/
│   └── src/ (components, pages, layouts, hooks, services, contexts, routes, types, styles)
└── docs/
```

Fluxo de uma requisição: `rota → middlewares (auth, validate) → controller → service → repository → Prisma → PostgreSQL`; qualquer `DomainError` sobe até o `errorHandler`, que responde `{ error: { code, message, details } }` com o status correto.

## 8. Decisões técnicas

| Decisão                                                   | Justificativa                                                                                                                               |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **Express**                                               | menor curva de aprendizado; a arquitetura em camadas fica explícita no nosso código (no NestJS ela viria pronta e seria menos demonstrável) |
| JWT no header `Authorization`                             | front e API em domínios diferentes (Vercel × Render)                                                                                        |
| bcrypt (`bcryptjs`)                                       | hash com salt; sem compilação nativa no Windows                                                                                             |
| Dinheiro em centavos no domínio, `Decimal(10,2)` no banco | evita erros de ponto flutuante                                                                                                              |
| Vite + React + CSS puro com variáveis                     | sem dependência de framework de UI; identidade visual própria                                                                               |
| Repositórios em memória para testes                       | testes das regras de negócio rodam sem banco                                                                                                |
| `backend/` e `frontend/` independentes                    | cada pasta tem seu `package.json`, lockfile e README; back e front evoluem em branches separadas, integradas por pull request               |

## 9. Plano de módulos e commits

| #   | Módulo                                           | Commit previsto                                                             |
| --- | ------------------------------------------------ | --------------------------------------------------------------------------- |
| 0   | Análise e planejamento                           | `docs: adicionar análise e planejamento do projeto`                         |
| 1   | Estrutura, TypeScript strict, ESLint, Prettier   | `build: configurar monorepo com typescript, eslint e prettier`              |
| 2   | Prisma: schema, migration e seed                 | `feat: criar schema prisma, migration inicial e seed`                       |
| 3   | Núcleo do domínio (erros, generics, estratégias) | `feat: implementar núcleo de domínio com exceções, generics e polimorfismo` |
| 4   | Auth e usuários                                  | `feat: implementar autenticação jwt e perfis de acesso`                     |
| 5   | Catálogo e precificação                          | `feat: implementar catálogo de produtos, marcas, categorias e tags`         |
| 6   | Estoque e clientes                               | `feat: implementar movimentação de estoque e clientes com lgpd`             |
| 7   | Pedidos com transação                            | `feat: implementar pedidos com transação de estoque`                        |
| 8   | Relatórios                                       | `feat: implementar relatórios com agregação`                                |
| 9   | Testes do back-end                               | `test: adicionar testes das regras de negócio`                              |
| 10  | Front: base, identidade visual, auth             | `feat: criar base do frontend com identidade visual e login`                |
| 11  | Front: vitrine pública                           | `feat: criar vitrine pública com carrinho e pedido`                         |
| 12  | Front: painel administrativo                     | `feat: criar painel administrativo`                                         |
| 13  | Publicação e backup                              | `build: configurar deploy e rotina de backup`                               |
| 14  | Documentação acadêmica e auditoria               | `docs: adicionar manual, relatório e auditoria de requisitos`               |
