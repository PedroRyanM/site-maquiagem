# Relatório de Atividade de Extensão – resumo

O relatório oficial, no modelo da UNIFAN e com os anexos assinados pelo gov.br, foi entregue à coordenação em
PDF. Este arquivo registra no repositório os mesmos dados.

## Identificação

| Campo                 | Valor                                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------ |
| Título                | Web para a Comunidade: aplicações web em TypeScript para organizações locais – Loja de Maquiagens BellaFemme |
| Instituição           | UNIFAN – Centro Universitário Alfredo Nasser                                                                 |
| Curso / período       | Engenharia de Software, 5º período                                                                           |
| Disciplina            | Programação Orientada a Objetos III                                                                          |
| Responsável           | Prof. Daniel Corrêa da Silva                                                                                 |
| Estudantes            | Mateus Sousa de Moraes e Pedro Ryan Mendes Silva                                                             |
| Parceiro              | BellaFemme – revenda de maquiagens (pequeno empreendedor), responsável Welgina Carla Costa de Sousa Moraes   |
| Áreas                 | Ciências Exatas e da Terra; Engenharia/Tecnologia                                                            |
| Áreas temáticas       | Tecnologia e produção; Comunicação                                                                           |
| Caracterização        | Projeto, com prestação de serviço                                                                            |
| Período de realização | 28/11/2026 a 04/12/2026                                                                                      |
| Carga horária         | 45 horas                                                                                                     |

## Objetivo e justificativa

**Objetivo:** desenvolver, testar e entregar à BellaFemme uma aplicação web que organize o catálogo, os pedidos
e o estoque, aplicando Programação Orientada a Objetos com TypeScript, React e Prisma.

**Justificativa:** a revenda vende por WhatsApp, Instagram e pessoalmente, com preços, estoque e pedidos
controlados à mão. A aplicação reúne os pedidos de todos os canais, sugere o preço a partir do custo, baixa o
estoque ao confirmar a venda e mostra o resultado do período, com cuidado no tratamento dos dados das clientes
(LGPD).

## Síntese das atividades

| Data          | Atividade                                                                                          | Evidência                                       |
| ------------- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| 28/11/2026    | Análise da proposta e planejamento: módulos, perfis, histórias de usuário, regras, modelo de dados | `docs/01-analise.md`, `docs/02-planejamento.md` |
| 30/11/2026    | Primeira visita à revenda: canais de venda, formas de pagamento e regra de preço de 45%            | Requisitos em `docs/01-analise.md`              |
| 28/11 a 04/12 | Back-end, front-end e testes automatizados; fotos de 22 produtos reais fornecidas pela loja        | Commits e pull requests do repositório          |
| 04/12/2026    | Carta de aceite assinada, oficina de capacitação e entrega do código e do manual                   | Carta de aceite e lista de presença (gov.br)    |

## Aspectos positivos

- A aplicação resolve um problema real: reúne os pedidos dos três canais, sugere o preço pela regra da loja e
  baixa o estoque quando a venda é confirmada.
- A parceira participou do levantamento de requisitos e forneceu fotos dos produtos reais.
- A equipe aplicou os conteúdos da disciplina num caso real: classes abstratas e polimorfismo, generics,
  arquitetura em camadas com injeção de dependência, transações no banco e LGPD.
- As regras de negócio estão cobertas por testes automatizados (ver `docs/06-testes.md`).

## Dificuldades encontradas

- **Regra de preço:** "45% de lucro" podia ser markup ou margem. O sistema implementa as duas e a loja escolhe.
- **Fuso horário:** os relatórios liam as datas em UTC e escondiam as vendas do dia no horário de Brasília.
  Corrigido, com teste automatizado.
- **Ambiente:** falhas de rede ao instalar pacotes, banco parado e senha com caractere especial na conexão.
  Os passos ficaram documentados nos READMEs.
- **Organização em equipe:** o repositório foi reorganizado em `backend/` e `frontend/`, em branches separadas
  integradas por pull request.

## Resultados

| Campo                           | Valor                                                        |
| ------------------------------- | ------------------------------------------------------------ |
| Nº de atendimentos              | 2 (visita em 30/11/2026 e oficina em 04/12/2026)             |
| Nº de estudantes (por curso)    | 2 – Engenharia de Software                                   |
| Nº de participantes externos    | 1 (responsável pela revenda)                                 |
| Nº de docentes / técnicos       | 1 / 0                                                        |
| Nº de parcerias e especificação | 1 – BellaFemme, revenda de maquiagens (pequeno empreendedor) |

## Outras informações

| Item                      | Valor                                                                                                           |
| ------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Repositório               | https://github.com/PedroRyanM/site-maquiagem                                                                    |
| Publicação                | Não publicada em servidor, por orientação do professor; entregue pelo repositório (ver `docs/04-publicacao.md`) |
| Funcionalidades entregues | ver `docs/08-auditoria.md`                                                                                      |
| Manutenção                | código versionado no GitHub, roteiro de backup e restauração, manual do usuário                                 |

## Anexos do relatório oficial

- Anexo I – capturas de tela da aplicação em funcionamento, com dados fictícios e sem imagens de pessoas.
- Anexo II – lista de presença da oficina, assinada pelos estudantes no gov.br.
- Anexo III – carta de aceite, assinada pela responsável pela revenda no gov.br.
