import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

import { generateOrderCode } from '../src/services/OrderService.js';
import { type TestContext, createTestContext, seedCatalog } from './support/testApp.js';

let ctx: TestContext;
let batom: string; // estoque 10, preço 14,50, custo 10,00
let gloss: string; // estoque 3, preço 20,00, custo 12,00

beforeEach(async () => {
  ctx = await createTestContext();
  const seed = await seedCatalog(ctx.repos);
  batom = seed.product.id;
  const created = await ctx.repos.products.create({
    name: 'Gloss',
    slug: 'gloss',
    description: '',
    imageUrl: null,
    costPrice: 12,
    salePrice: 20,
    minStock: 1,
    active: true,
    categoryId: seed.category.id,
    brandId: seed.brand.id,
    tagIds: [],
  });
  gloss = created.id;
  ctx.repos.products.setStock(gloss, 3);
});

const stockOf = async (id: string) => (await ctx.repos.products.findById(id))?.stock;

const publicOrder = (items = [{ productId: batom, quantity: 2 }]) => ({
  customer: { name: 'Cliente Teste', phone: '62 99999-1234' },
  items,
  paymentMethod: 'PIX',
  privacyConsent: true,
});

async function placeOrder(items?: { productId: string; quantity: number }[]) {
  const res = await request(ctx.app).post('/api/public/orders').send(publicOrder(items));
  expect(res.status).toBe(201);
  return (await ctx.repos.orders.findByCode(res.body.code))!;
}

async function setStatus(id: string, status: string, role: 'ADMIN' | 'OPERADOR' = 'OPERADOR') {
  return request(ctx.app)
    .patch(`/api/orders/${id}/status`)
    .set(await ctx.auth(role))
    .send({ status });
}

describe('Pedido pela vitrine (HU03)', () => {
  it('cria PENDENTE, calcula total e NÃO baixa estoque (RN01)', async () => {
    const res = await request(ctx.app)
      .post('/api/public/orders')
      .send(
        publicOrder([
          { productId: batom, quantity: 2 },
          { productId: gloss, quantity: 1 },
        ]),
      );
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ status: 'PENDENTE', total: 49 });
    expect(res.body.code).toMatch(/^PED-\d{6}-[A-Z0-9]{4}$/);
    expect(res.body.customer).toBeUndefined(); // recibo sem dados pessoais
    expect(await stockOf(batom)).toBe(10);

    const order = await ctx.repos.orders.findByCode(res.body.code);
    expect(order?.channel).toBe('SITE');
    expect(order?.customer.phone).toBe('62999991234');
  });

  it('exige aceite do aviso de privacidade (LGPD)', async () => {
    const res = await request(ctx.app)
      .post('/api/public/orders')
      .send({ ...publicOrder(), privacyConsent: false });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('privacyConsent');
  });

  it('recusa quantidade acima do estoque e produto inativo (RN10)', async () => {
    const tooMany = await request(ctx.app)
      .post('/api/public/orders')
      .send(publicOrder([{ productId: gloss, quantity: 4 }]));
    expect(tooMany.status).toBe(422);

    await ctx.repos.products.update(gloss, { active: false });
    const inactive = await request(ctx.app)
      .post('/api/public/orders')
      .send(publicOrder([{ productId: gloss, quantity: 1 }]));
    expect(inactive.status).toBe(400);
    expect(ctx.repos.orders.all()).toHaveLength(0);
  });

  it('itens repetidos no carrinho são somados', async () => {
    const order = await placeOrder([
      { productId: batom, quantity: 1 },
      { productId: batom, quantity: 2 },
    ]);
    expect(order.items).toHaveLength(1);
    expect(order.items[0]?.quantity).toBe(3);
  });

  it('reaproveita o cliente pelo telefone', async () => {
    await placeOrder();
    await placeOrder();
    expect(ctx.repos.customers.all()).toHaveLength(1);
  });

  it('o recibo pode ser consultado pelo código', async () => {
    const order = await placeOrder();
    const res = await request(ctx.app).get(`/api/public/orders/${order.code.toLowerCase()}`);
    expect(res.status).toBe(200);
    expect(res.body.items[0]).toEqual({
      productName: 'Batom Matte',
      quantity: 2,
      unitPrice: 14.5,
      subtotal: 29,
    });
  });

  it('congela o preço do item (RN05)', async () => {
    const order = await placeOrder();
    await ctx.repos.products.update(batom, { salePrice: 99 });
    const after = await ctx.repos.orders.findById(order.id);
    expect(after?.items[0]?.unitPrice).toBe(14.5);
    expect(after?.total).toBe(29);
  });
});

describe('Confirmação e cancelamento com transação de estoque', () => {
  it('confirmar baixa o estoque de todos os itens e registra as saídas (RN03)', async () => {
    const order = await placeOrder([
      { productId: batom, quantity: 2 },
      { productId: gloss, quantity: 3 },
    ]);
    const res = await setStatus(order.id, 'CONFIRMADO');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('CONFIRMADO');
    expect(res.body.confirmedAt).toEqual(expect.any(String));
    expect(res.body.nextStatuses).toEqual(['ENTREGUE', 'CANCELADO']);
    expect(await stockOf(batom)).toBe(8);
    expect(await stockOf(gloss)).toBe(0);

    const movements = ctx.repos.stockMovements.all();
    expect(movements).toHaveLength(2);
    expect(movements.every((m) => m.type === 'SAIDA' && m.orderId === order.id)).toBe(true);
  });

  it('se faltar estoque em UM item, nada muda: nem estoque, nem status (rollback)', async () => {
    const order = await placeOrder([
      { productId: batom, quantity: 2 },
      { productId: gloss, quantity: 3 },
    ]);
    ctx.repos.products.setStock(gloss, 1); // alguém vendeu antes da confirmação

    const res = await setStatus(order.id, 'CONFIRMADO');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INSUFFICIENT_STOCK');
    expect(await stockOf(batom)).toBe(10);
    expect(await stockOf(gloss)).toBe(1);
    expect((await ctx.repos.orders.findById(order.id))?.status).toBe('PENDENTE');
    expect(ctx.repos.stockMovements.all()).toHaveLength(0);
  });

  it('cancelar pedido confirmado devolve o estoque (RN04)', async () => {
    const order = await placeOrder();
    await setStatus(order.id, 'CONFIRMADO');
    expect(await stockOf(batom)).toBe(8);

    const res = await setStatus(order.id, 'CANCELADO');
    expect(res.body.status).toBe('CANCELADO');
    expect(await stockOf(batom)).toBe(10);
    expect(ctx.repos.stockMovements.all().map((m) => m.type)).toEqual(['SAIDA', 'ENTRADA']);
  });

  it('cancelar pedido pendente não mexe no estoque', async () => {
    const order = await placeOrder();
    await setStatus(order.id, 'CANCELADO');
    expect(await stockOf(batom)).toBe(10);
    expect(ctx.repos.stockMovements.all()).toHaveLength(0);
  });

  it('bloqueia transições inválidas (RN02)', async () => {
    const order = await placeOrder();
    expect((await setStatus(order.id, 'ENTREGUE')).status).toBe(422);
    await setStatus(order.id, 'CONFIRMADO');
    await setStatus(order.id, 'ENTREGUE');
    const res = await setStatus(order.id, 'CANCELADO');
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('INVALID_STATUS_TRANSITION');
    expect(await stockOf(batom)).toBe(8);
  });
});

describe('Pedidos no painel', () => {
  it('equipe lança pedido do WhatsApp; custo só aparece para ADMIN (RN13)', async () => {
    const res = await request(ctx.app)
      .post('/api/orders')
      .set(await ctx.auth('OPERADOR'))
      .send({
        customer: { name: 'Cliente Zap', phone: '62988887777' },
        items: [{ productId: batom, quantity: 1 }],
        channel: 'WHATSAPP',
        paymentMethod: 'CARTAO',
      });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ channel: 'WHATSAPP', createdBy: { name: 'Operador' } });
    expect(res.body.items[0].unitCost).toBeUndefined();

    const asAdmin = await request(ctx.app)
      .get(`/api/orders/${res.body.id}`)
      .set(await ctx.auth('ADMIN'));
    expect(asAdmin.body.items[0].unitCost).toBe(10);
  });

  it('lista com filtro por status e busca por cliente', async () => {
    const a = await placeOrder();
    await placeOrder();
    await setStatus(a.id, 'CONFIRMADO');
    const headers = await ctx.auth('OPERADOR');

    const confirmed = await request(ctx.app).get('/api/orders?status=CONFIRMADO').set(headers);
    expect(confirmed.body.total).toBe(1);
    const search = await request(ctx.app).get('/api/orders?search=cliente teste').set(headers);
    expect(search.body.total).toBe(2);
  });

  it('pedidos exigem login', async () => {
    expect((await request(ctx.app).get('/api/orders')).status).toBe(401);
  });
});

describe('Código do pedido', () => {
  it('tem data e sufixo sem caracteres ambíguos', () => {
    const code = generateOrderCode(new Date('2026-12-03T12:00:00Z'));
    expect(code).toMatch(/^PED-261203-[A-HJ-NP-Z2-9]{4}$/);
  });
});
