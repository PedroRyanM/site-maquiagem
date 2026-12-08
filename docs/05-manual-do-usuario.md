# Manual do usuário

Para quem administra a loja (perfil **Administração**) e para quem atende (perfil **Atendimento**).

## Acesso

1. Abra o endereço da loja e clique em **Área da equipe** no rodapé (ou acesse `/entrar`).
2. Entre com e-mail e senha. Depois de 8 horas sem sair, o sistema pede login de novo.
3. Para sair, use **Sair** no menu lateral. Em computador compartilhado, sempre saia.

| O que dá para fazer                            | Administração |  Atendimento  |
| ---------------------------------------------- | :-----------: | :-----------: |
| Ver resumo de vendas                           |       ✓       | ✓ (sem lucro) |
| Lançar, confirmar, entregar e cancelar pedidos |       ✓       |       ✓       |
| Registrar entrada, saída e ajuste de estoque   |       ✓       |       ✓       |
| Cadastrar e editar clientes                    |       ✓       |       ✓       |
| Anonimizar ou excluir clientes                 |       ✓       |               |
| Cadastrar produtos, ver custo e lucro          |       ✓       |               |
| Categorias, marcas e características           |       ✓       |               |
| Criar e desativar acessos da equipe            |       ✓       |               |

## Rotina do dia a dia

### 1. Pedido que chegou pelo site

1. No **Resumo**, o aviso amarelo mostra quantos pedidos esperam confirmação. Clique nele.
2. Abra o pedido, confira os itens e chame a cliente pelo WhatsApp (o telefone é um link).
3. Combinados entrega e pagamento, clique em **Confirmar pedido**. O estoque é baixado nessa hora.
   Se faltar algum produto, o sistema avisa e não muda nada.
4. Depois de entregar, clique em **Marcar como entregue**.

### 2. Venda pelo WhatsApp, Instagram ou pessoalmente

1. **Pedidos → Lançar pedido**.
2. Preencha nome e telefone da cliente, o canal e a forma de pagamento.
3. Escolha os produtos (só aparecem os que têm estoque) e ajuste as quantidades.
4. **Lançar pedido**. Ele começa pendente: confirme quando o pagamento estiver certo.

### 3. Cancelamento

Abra o pedido e clique em **Cancelar pedido**. Se ele já estava confirmado, as unidades voltam para o
estoque automaticamente. Pedidos entregues não podem ser cancelados.

### 4. Chegou mercadoria

1. **Estoque → Registrar movimentação**.
2. Escolha o produto, marque **Entrada**, informe a quantidade e o motivo (ex.: "Compra fornecedor").
3. Use **Ajuste** quando contar a prateleira e o número for diferente do sistema: informe o saldo contado
   e o motivo. Use **Saída** para perdas, brindes ou uso próprio (vendas dão baixa sozinhas).

### 5. Produto novo (Administração)

1. **Produtos → Cadastrar produto**.
2. Informe nome, categoria, marca e custo. O sistema mostra o **preço sugerido** pela regra de 45%;
   deixe o preço em branco para usar a sugestão ou digite outro valor (nunca menor que o custo).
3. O produto começa com estoque zero: registre a entrada na tela **Estoque**.
4. Desmarque **Mostrar na vitrine** para esconder o produto sem apagar.
5. **Excluir** apaga produtos nunca vendidos; os já vendidos ficam apenas inativos, para não perder o histórico.

## Clientes e privacidade (LGPD)

- Guardamos só nome, telefone e, se a cliente quiser, e-mail.
- Ao cadastrar pelo painel, confirme que a cliente autorizou.
- Se uma cliente pedir para apagar os dados: **Clientes → Anonimizar** (Administração). O nome e o
  telefone somem; os pedidos continuam nos relatórios sem identificação. Não dá para desfazer.
- Não exporte listas de clientes para planilhas ou grupos.

## Resumo e relatórios

O **Resumo** mostra, para 7, 30 ou 90 dias: total vendido, quantidade de pedidos, ticket médio, itens
vendidos, vendas por dia, por canal, os mais vendidos e os pedidos por situação. A Administração vê também
o lucro estimado (preço de venda menos o custo registrado no momento da venda).

## Equipe (Administração)

**Equipe → Criar acesso**: informe nome, e-mail, uma senha provisória e o perfil. Peça para a pessoa trocar
a senha no primeiro acesso (Equipe → Trocar senha). Para tirar o acesso de alguém, use **Desativar**.

## Problemas comuns

| Situação                                  | O que fazer                                                        |
| ----------------------------------------- | ------------------------------------------------------------------ |
| "Sessão inválida ou expirada"             | Entre de novo.                                                     |
| O site demora na primeira abertura do dia | No plano gratuito o servidor "dorme" sem uso; aguarde ele acordar. |
| "Estoque insuficiente" ao confirmar       | Registre a entrada do produto ou ajuste o pedido com a cliente.    |
| Esqueci a senha                           | Peça para outra pessoa com perfil Administração trocar.            |
