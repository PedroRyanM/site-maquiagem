# Etapa 1 – Análise

> Fonte principal: _Proposta de Projeto de Extensão – POO III_ (UNIFAN, Prof. Daniel Corrêa da Silva).

## 1. Organização parceira

| Campo                               | Valor                                                                                                      |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Segmento                            | Pequeno empreendedor – revenda de maquiagens (categoria prevista no PDF: "pequenos empreendedores locais") |
| Tipo                                | Revenda familiar (empreendimento informal)                                                                 |
| Canais de venda informados          | WhatsApp, Instagram e venda presencial                                                                     |
| Formas de pagamento informadas      | Pix e cartão (maquininha)                                                                                  |
| Regra de preço informada            | 45% de lucro sobre o custo (o sistema aceita _markup_ ou _margem_ — ver RN07)                              |
| Nome da organização                 | BellaFemme                                                                                                 |
| Responsável no parceiro             | Welgina Carla Costa de Sousa Moraes                                                                        |
| Termo de parceria / carta de aceite | Carta de aceite assinada em 04/12/2026 (gov.br)                                                            |
| Aprovação do escopo pelo professor  | Aprovado pelo Prof. Daniel Corrêa da Silva                                                                 |

O exemplo do PDF que mais se aproxima é: _"Catálogo de produtos com registro de pedidos e estoque (cooperativa ou feira de economia solidária)"_.

### Problema a resolver (validado com o parceiro em 30/11/2026)

Pequenas revendas de maquiagem costumam vender por WhatsApp, Instagram e presencialmente, controlando produtos, preços e estoque em planilhas ou de cabeça. Isso gera:

- falta de controle de estoque (vender o que não existe mais);
- preço de venda calculado à mão a partir do custo, sujeito a erro;
- pedidos espalhados entre conversas, sem histórico;
- nenhuma visão de quanto foi vendido, por qual canal e com qual lucro;
- dados de clientes guardados sem cuidado (LGPD).

### Proposta de sistema

**Loja de Maquiagens – Catálogo, Pedidos e Estoque**

- **Vitrine pública** (sem login): catálogo com busca, filtros e paginação; página do produto; carrinho; envio de pedido com aviso de privacidade.
- **Painel administrativo** (com login): produtos, marcas, categorias, tags, clientes, pedidos, movimentações de estoque, relatórios e usuários.

## 2. Requisitos extraídos do PDF

### 2.1 Requisitos técnicos mínimos (tabela "Requisitos técnicos mínimos")

| ID   | Requisito                                                                           | Origem no PDF           |
| ---- | ----------------------------------------------------------------------------------- | ----------------------- |
| RT01 | TypeScript em modo `strict`                                                         | POO com TypeScript      |
| RT02 | Regras de negócio em classes de serviço                                             | POO com TypeScript      |
| RT03 | Interfaces para os repositórios                                                     | POO com TypeScript      |
| RT04 | Ao menos uma classe abstrata ou hierarquia com polimorfismo                         | POO com TypeScript      |
| RT05 | Uso de genéricos (ex.: repositório ou resposta paginada genérica)                   | POO com TypeScript      |
| RT06 | Erros de domínio em classes próprias de exceção                                     | POO com TypeScript      |
| RT07 | API REST em TypeScript (Express, Fastify ou NestJS)                                 | Arquitetura do back-end |
| RT08 | Camadas: rotas/controladores, serviços, repositórios                                | Arquitetura do back-end |
| RT09 | Injeção de dependência ao menos por construtor                                      | Arquitetura do back-end |
| RT10 | Validação das entradas (ex.: Zod)                                                   | Arquitetura do back-end |
| RT11 | Ao menos 5 models no schema Prisma                                                  | Prisma                  |
| RT12 | Ao menos um relacionamento 1:N e um N:N                                             | Prisma                  |
| RT13 | Migrations versionadas                                                              | Prisma                  |
| RT14 | Script de seed com dados fictícios                                                  | Prisma                  |
| RT15 | Ao menos uma transação                                                              | Prisma                  |
| RT16 | Consulta com agregação (count, sum ou groupBy) que gere relatório útil              | Prisma                  |
| RT17 | Componentes funcionais tipados                                                      | React                   |
| RT18 | Hooks: useState, useEffect e ao menos um hook próprio                               | React                   |
| RT19 | Rotas com React Router                                                              | React                   |
| RT20 | Formulários com validação e mensagens de erro                                       | React                   |
| RT21 | Listagens com busca e paginação                                                     | React                   |
| RT22 | Layout que funcione no celular                                                      | React                   |
| RT23 | Login com senha armazenada em hash                                                  | Segurança e perfis      |
| RT24 | Ao menos dois perfis com permissões diferentes                                      | Segurança e perfis      |
| RT25 | Parte pública sem login                                                             | Segurança e perfis      |
| RT26 | Testes automatizados das regras de negócio principais (Vitest/Jest)                 | Qualidade               |
| RT27 | ESLint e Prettier configurados                                                      | Qualidade               |
| RT28 | Front na Vercel/Netlify; API + PostgreSQL no Render/Railway (ou Docker no parceiro) | Publicação              |
| RT29 | Rotina de backup do banco                                                           | Publicação              |
| RT30 | Endereço entregue ao parceiro                                                       | Publicação              |
| RT31 | Coletar só o necessário (LGPD)                                                      | Dados pessoais          |
| RT32 | Aviso de privacidade nos formulários públicos                                       | Dados pessoais          |
| RT33 | Nenhum dado real ou senha no repositório (variáveis de ambiente)                    | Dados pessoais          |

### 2.2 Requisitos de processo (Metodologia e Cronograma)

| ID   | Requisito                                                                           |
| ---- | ----------------------------------------------------------------------------------- |
| RP01 | Repositório Git com branches e pull requests revisados por outro integrante         |
| RP02 | Quadro de tarefas (GitHub Projects ou similar) com histórias de usuário por ciclo   |
| RP03 | Registro de encontros com o parceiro (data, presentes, decisões, fotos autorizadas) |
| RP04 | Ciclos de 2 semanas com versão publicada testada pelo parceiro                      |
| RP05 | Documento de requisitos e protótipo validados com o parceiro                        |
| RP06 | Diagrama de classes                                                                 |
| RP07 | Manual do usuário e oficina de capacitação (com lista de presença)                  |
| RP08 | Relatório de Atividade de Extensão (campos das páginas 6–8)                         |

### 2.3 Relatório de Atividade de Extensão (pp. 6–8)

Campos que a equipe preenche (resumo em `docs/07-relatorio-extensao.md`): objetivos e justificativa adaptados; síntese das atividades com datas reais; aspectos positivos; dificuldades; nº de atendimentos; nº de estudantes por curso; nº de participantes externos; nº de docentes/técnicos; parcerias; outras informações (URL, funcionalidades, repositório, nº de pedidos feitos pelo público, plano de manutenção); Anexo I (fotos autorizadas, capturas sem dados reais); Anexo II (assinaturas).

## 3. Funcionalidades necessárias

| Módulo          | Funcionalidades                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------- |
| Autenticação    | Login (JWT), senha com bcrypt, perfis ADMIN e OPERADOR, proteção de rotas                                     |
| Catálogo        | CRUD de produtos, marcas, categorias e tags; produto com várias tags (N:N); inativação                        |
| Precificação    | Preço sugerido a partir do custo, com estratégia configurável (markup ou margem)                              |
| Estoque         | Entradas, saídas e ajustes com histórico; alerta de estoque mínimo                                            |
| Clientes        | Cadastro mínimo com consentimento LGPD; anonimização                                                          |
| Pedidos         | Pedido pela vitrine ou pelo painel; confirmação com baixa de estoque em transação; cancelamento com devolução |
| Relatórios      | Vendas por período, por canal, produtos mais vendidos, lucro estimado, estoque baixo                          |
| Vitrine pública | Busca, filtros, paginação, página do produto, carrinho, envio de pedido com aviso de privacidade              |
| Usuários        | ADMIN cadastra/desativa operadores                                                                            |

## 4. Riscos técnicos

| Risco                                                                    | Impacto                     | Mitigação                                                                         |
| ------------------------------------------------------------------------ | --------------------------- | --------------------------------------------------------------------------------- |
| Concorrência na baixa de estoque (dois pedidos do mesmo item)            | Estoque negativo            | Baixa dentro de `prisma.$transaction` com decremento condicional (`stock >= qtd`) |
| Valores monetários com ponto flutuante                                   | Centavos errados            | `Decimal` no Prisma e cálculos em centavos (inteiros) no domínio                  |
| Planos gratuitos de hospedagem (hibernação, limites, expiração do banco) | App lento ou banco perdido  | Confirmar limites na Etapa 6; backup automatizado fora do provedor                |
| Dados pessoais de clientes reais                                         | Infração à LGPD             | Coleta mínima, consentimento registrado, anonimização, seed só fictício           |
| CORS e variáveis de ambiente entre Vercel e Render                       | Front não acessa a API      | `CORS_ORIGIN` por ambiente; `VITE_API_URL` no front                               |
| Imagens de produtos                                                      | Armazenamento pago          | Guardar apenas URL da imagem (upload fica fora do escopo inicial)                 |
| Falhas de rede ou de configuração ao instalar o ambiente                 | Projeto não sobe na máquina | Passo a passo de instalação no `backend/README.md` e no `frontend/README.md`      |

## 5. Fora do escopo (para caber no semestre)

Pagamento online, cálculo de frete, upload de imagens, notificações automáticas por WhatsApp e app nativo.
