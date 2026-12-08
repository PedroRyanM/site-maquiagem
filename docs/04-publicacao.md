# Publicação, backup e entrega

## Situação na entrega (04/12/2026)

Por orientação do professor responsável, a aplicação **não foi publicada em servidor** durante a disciplina.
A entrega à BellaFemme foi feita pelo repositório, com as instruções de instalação (`backend/README.md` e
`frontend/README.md`) e o manual do usuário ([05-manual-do-usuario.md](05-manual-do-usuario.md)). A aplicação
foi demonstrada rodando localmente na oficina de capacitação de 04/12/2026.

O restante deste documento é o roteiro para publicar a aplicação depois, se a loja quiser.

## Arquitetura prevista em produção

```
Clientes / equipe ──► Vercel (React)  ──HTTPS──►  Render (API Node)  ──►  PostgreSQL
```

> Os limites dos planos gratuitos mudam com o tempo (hibernação da API, validade do banco gratuito).
> Confira as regras atuais do Render e da Vercel antes de publicar.

## 1. Banco e API no Render

1. Crie um **PostgreSQL** no Render e copie a _External Database URL_.
2. Crie um **Web Service** apontando para este repositório, com:

| Campo          | Valor                                            |
| -------------- | ------------------------------------------------ |
| Root Directory | `backend`                                        |
| Build Command  | `npm ci && npm run build`                        |
| Start Command  | `npx prisma migrate deploy && npm start`         |
| Health check   | `/api/health` (deve responder `{"status":"ok"}`) |

3. Variáveis de ambiente (as mesmas do `backend/.env.example`): `NODE_ENV=production`, `DATABASE_URL`,
   `JWT_SECRET` (segredo forte), `JWT_EXPIRES_IN`, `CORS_ORIGIN` (endereço da Vercel), `APP_TIMEZONE`,
   `PRICING_STRATEGY` e `PRICING_PERCENT`.

**Primeiro administrador (produção).** O seed apaga os dados e é bloqueado em produção. Para criar o primeiro
acesso real, rode uma vez na sua máquina, dentro de `backend/`, apontando para o banco do Render:

```bash
# PowerShell: $env:DATABASE_URL="<External Database URL do Render>"
DATABASE_URL="<External Database URL>" npx tsx scripts/create-admin.ts "Nome" email@dominio.com
```

O script pede a senha no terminal; ela não fica no histórico nem no repositório.

## 2. Front-end na Vercel

1. vercel.com → **Add New → Project** → este repositório.
2. **Root Directory:** `frontend`. As configurações de build e o redirecionamento das rotas do React Router já
   estão em [`frontend/vercel.json`](../frontend/vercel.json).
3. Variáveis de ambiente:

| Variável               | Valor                                 |
| ---------------------- | ------------------------------------- |
| `VITE_API_URL`         | `https://<sua-api>.onrender.com/api`  |
| `VITE_STORE_NAME`      | `BellaFemme`                          |
| `VITE_STORE_WHATSAPP`  | número com DDI, só dígitos (opcional) |
| `VITE_STORE_INSTAGRAM` | usuário sem @ (opcional)              |

## 3. Backup do banco

| Rotina      | Comando                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------ |
| Backup      | `pg_dump --format=custom --file=backup-AAAAMMDD.dump "<URL do banco>"`                     |
| Restauração | `pg_restore --clean --if-exists --no-owner --dbname="<URL do banco>" backup-AAAAMMDD.dump` |

O backup e a restauração foram testados num PostgreSQL 16 local (ver [06-testes.md](06-testes.md)).
Recomenda-se fazer um backup por semana e guardar fora do provedor (por exemplo, no Google Drive da loja).

## 4. Antes de entregar o endereço à loja

- [ ] Vitrine e painel (`/entrar`) abrindo pelo endereço público
- [ ] Primeiro administrador criado com o script e senha trocada pela responsável
- [ ] Nome, WhatsApp e Instagram da loja conferidos na vitrine
- [ ] Primeiro backup feito e restaurado num banco de teste
