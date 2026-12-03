import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

import { type TestContext, createTestContext, seedCatalog } from './support/testApp.js';

let ctx: TestContext;
let productId: string;

beforeEach(async () => {
  ctx = await createTestContext();
  productId = (await seedCatalog(ctx.repos)).product.id; // estoque inicial: 10
});

const stockOf = async (id: string) => (await ctx.repos.products.findById(id))?.stock;

describe('Movimentação de estoque', () => {
  it('entrada soma e grava histórico com usuário', async () => {
    const res = await request(ctx.app)
      .post('/api/inventory/movements')
      .set(await ctx.auth('OPERADOR'))
      .send({ productId, type: 'ENTRADA', quantity: 5, reason: 'Compra fornecedor' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      type: 'ENTRADA',
      balanceAfter: 15,
      user: { name: 'Operador' },
      product: { name: 'Batom Matte' },
    });
    expect(await stockOf(productId)).toBe(15);
  });

  it('saída maior que o saldo é recusada e nada é gravado (RN08 + rollback)', async () => {
    const res = await request(ctx.app)
      .post('/api/inventory/movements')
      .set(await ctx.auth('OPERADOR'))
      .send({ productId, type: 'SAIDA', quantity: 11 });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INSUFFICIENT_STOCK');
    expect(await stockOf(productId)).toBe(10);
    expect(ctx.repos.stockMovements.all()).toHaveLength(0);
  });

  it('ajuste exige motivo (RN09)', async () => {
    const headers = await ctx.auth('ADMIN');
    const noReason = await request(ctx.app)
      .post('/api/inventory/movements')
      .set(headers)
      .send({ productId, type: 'AJUSTE', quantity: 3 });
    expect(noReason.status).toBe(400);

    const ok = await request(ctx.app)
      .post('/api/inventory/movements')
      .set(headers)
      .send({ productId, type: 'AJUSTE', quantity: 3, reason: 'Contagem de inventário' });
    expect(ok.body.balanceAfter).toBe(3);
  });

  it('produto inexistente dá 404', async () => {
    const res = await request(ctx.app)
      .post('/api/inventory/movements')
      .set(await ctx.auth('ADMIN'))
      .send({ productId: crypto.randomUUID(), type: 'ENTRADA', quantity: 1 });
    expect(res.status).toBe(404);
  });

  it('histórico é paginado e filtra por tipo, do mais recente para o mais antigo', async () => {
    const headers = await ctx.auth('ADMIN');
    for (const quantity of [1, 2, 3]) {
      await request(ctx.app)
        .post('/api/inventory/movements')
        .set(headers)
        .send({ productId, type: 'ENTRADA', quantity });
    }
    await request(ctx.app)
      .post('/api/inventory/movements')
      .set(headers)
      .send({ productId, type: 'SAIDA', quantity: 1 });

    const res = await request(ctx.app)
      .get('/api/inventory/movements?type=ENTRADA&pageSize=2')
      .set(headers);
    expect(res.body).toMatchObject({ total: 3, totalPages: 2 });
    expect(res.body.items.map((m: { quantity: number }) => m.quantity)).toEqual([3, 2]);
  });

  it('exige login', async () => {
    expect((await request(ctx.app).get('/api/inventory/movements')).status).toBe(401);
  });
});

describe('Clientes e LGPD', () => {
  const body = { name: 'Maria Exemplo', phone: '(62) 99999-0000', consent: true };

  it('cadastra só com consentimento e guarda o telefone só com dígitos', async () => {
    const headers = await ctx.auth('OPERADOR');
    const noConsent = await request(ctx.app)
      .post('/api/customers')
      .set(headers)
      .send({ ...body, consent: false });
    expect(noConsent.status).toBe(400);

    const res = await request(ctx.app).post('/api/customers').set(headers).send(body);
    expect(res.status).toBe(201);
    expect(res.body.phone).toBe('62999990000');
    expect(res.body.consentAt).toEqual(expect.any(String));
  });

  it('telefone repetido dá conflito', async () => {
    const headers = await ctx.auth('OPERADOR');
    await request(ctx.app).post('/api/customers').set(headers).send(body);
    const dup = await request(ctx.app)
      .post('/api/customers')
      .set(headers)
      .send({ ...body, name: 'Outra' });
    expect(dup.status).toBe(409);
  });

  it('ADMIN anonimiza (HU13); OPERADOR não pode', async () => {
    const created = await request(ctx.app)
      .post('/api/customers')
      .set(await ctx.auth('OPERADOR'))
      .send({ ...body, email: 'maria@exemplo.com' });
    const url = `/api/customers/${created.body.id}/anonymize`;

    expect(
      (
        await request(ctx.app)
          .post(url)
          .set(await ctx.auth('OPERADOR'))
      ).status,
    ).toBe(403);

    const res = await request(ctx.app)
      .post(url)
      .set(await ctx.auth('ADMIN'));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ name: 'Cliente anonimizado', email: null });
    expect(res.body.phone).not.toContain('9999');
    expect(res.body.anonymizedAt).toEqual(expect.any(String));

    const edit = await request(ctx.app)
      .patch(`/api/customers/${created.body.id}`)
      .set(await ctx.auth('ADMIN'))
      .send({ name: 'Tentativa' });
    expect(edit.status).toBe(422);
  });

  it('cliente com pedidos não é excluído, só anonimizado', async () => {
    const created = await request(ctx.app)
      .post('/api/customers')
      .set(await ctx.auth('OPERADOR'))
      .send(body);
    ctx.repos.customers.countOrders = () => 2;
    const res = await request(ctx.app)
      .delete(`/api/customers/${created.body.id}`)
      .set(await ctx.auth('ADMIN'));
    expect(res.status).toBe(422);
  });

  it('busca clientes por nome', async () => {
    const headers = await ctx.auth('OPERADOR');
    await request(ctx.app).post('/api/customers').set(headers).send(body);
    await request(ctx.app)
      .post('/api/customers')
      .set(headers)
      .send({ ...body, name: 'Joana', phone: '62988887777' });
    const res = await request(ctx.app).get('/api/customers?search=joa').set(headers);
    expect(res.body.total).toBe(1);
  });
});
