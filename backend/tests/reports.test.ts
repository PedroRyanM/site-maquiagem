import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

import { ValidationError } from '../src/exceptions/index.js';
import { ReportService } from '../src/services/ReportService.js';
import { type TestContext, createTestContext, seedCatalog } from './support/testApp.js';

let ctx: TestContext;
let batom: string;

beforeEach(async () => {
  ctx = await createTestContext();
  batom = (await seedCatalog(ctx.repos)).product.id; // preço 14,50, custo 10,00, estoque 10
});

async function sell(quantity: number, channel: 'WHATSAPP' | 'INSTAGRAM', confirm = true) {
  const headers = await ctx.auth('ADMIN');
  const res = await request(ctx.app)
    .post('/api/orders')
    .set(headers)
    .send({
      customer: { name: 'Cliente', phone: '62999990000' },
      items: [{ productId: batom, quantity }],
      channel,
      paymentMethod: 'PIX',
    });
  if (confirm) {
    await request(ctx.app)
      .patch(`/api/orders/${res.body.id}/status`)
      .set(headers)
      .send({ status: 'CONFIRMADO' });
  }
  return res.body.id as string;
}

describe('Dashboard (agregações)', () => {
  beforeEach(async () => {
    await sell(2, 'WHATSAPP'); // 29,00
    await sell(1, 'WHATSAPP'); // 14,50
    await sell(3, 'INSTAGRAM'); // 43,50
    await sell(1, 'INSTAGRAM', false); // pendente: não entra nas vendas
  });

  it('soma vendas, itens, ticket médio e lucro (ADMIN)', async () => {
    const res = await request(ctx.app)
      .get('/api/reports/dashboard')
      .set(await ctx.auth('ADMIN'));
    expect(res.status).toBe(200);
    expect(res.body.sales).toEqual({
      orderCount: 3,
      revenue: 87,
      itemsSold: 6,
      averageTicket: 29,
      estimatedProfit: 27, // 87 - 6 × 10
      profitMarginPercent: 31.03,
    });
    expect(res.body.pendingOrders).toBe(1);
  });

  it('agrupa por canal e lista os mais vendidos', async () => {
    const res = await request(ctx.app)
      .get('/api/reports/dashboard')
      .set(await ctx.auth('ADMIN'));
    expect(res.body.byChannel).toEqual([
      { channel: 'WHATSAPP', orderCount: 2, revenue: 43.5 },
      { channel: 'INSTAGRAM', orderCount: 1, revenue: 43.5 },
    ]);
    expect(res.body.topProducts[0]).toMatchObject({
      name: 'Batom Matte',
      quantity: 6,
      revenue: 87,
    });
    expect(res.body.ordersByStatus).toEqual(
      expect.arrayContaining([
        { status: 'CONFIRMADO', count: 3 },
        { status: 'PENDENTE', count: 1 },
      ]),
    );
  });

  it('série diária tem 30 dias, com zero nos dias sem venda', async () => {
    const res = await request(ctx.app)
      .get('/api/reports/dashboard')
      .set(await ctx.auth('ADMIN'));
    expect(res.body.daily).toHaveLength(30);
    expect(res.body.daily.at(-1)).toMatchObject({ orderCount: 3, revenue: 87 });
    expect(res.body.daily[0]).toMatchObject({ orderCount: 0, revenue: 0 });
  });

  it('OPERADOR vê o painel, mas sem lucro e margem (RN13)', async () => {
    const res = await request(ctx.app)
      .get('/api/reports/dashboard')
      .set(await ctx.auth('OPERADOR'));
    expect(res.status).toBe(200);
    expect(res.body.sales.estimatedProfit).toBeUndefined();
    expect(res.body.sales.profitMarginPercent).toBeUndefined();
  });

  it('conta produtos com estoque baixo', async () => {
    // estoque 10 - 6 vendidos = 4; mínimo 2 → ainda ok. Ajusta para 1.
    ctx.repos.products.setStock(batom, 1);
    const res = await request(ctx.app)
      .get('/api/reports/dashboard')
      .set(await ctx.auth('OPERADOR'));
    expect(res.body.lowStockProducts).toBe(1);
  });

  it('período sem vendas zera os números', async () => {
    const res = await request(ctx.app)
      .get('/api/reports/dashboard?from=2020-01-01&to=2020-01-31')
      .set(await ctx.auth('ADMIN'));
    expect(res.body.sales).toMatchObject({ orderCount: 0, revenue: 0, averageTicket: 0 });
    expect(res.body.daily).toHaveLength(31);
  });
});

describe('Período do relatório', () => {
  it('data AAAA-MM-DD da query é o dia LOCAL inteiro (vendas de hoje entram)', async () => {
    const d = new Date();
    const today = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    await sell(1, 'WHATSAPP');
    const res = await request(ctx.app)
      .get(`/api/reports/dashboard?from=${today}&to=${today}`)
      .set(await ctx.auth('ADMIN'));
    expect(res.body.period).toEqual({ from: today, to: today });
    expect(res.body.sales.orderCount).toBe(1);
  });

  it('rejeita data inexistente', async () => {
    const res = await request(ctx.app)
      .get('/api/reports/dashboard?from=2026-02-30')
      .set(await ctx.auth('ADMIN'));
    expect(res.status).toBe(400);
  });

  it('padrão de 30 dias terminando hoje', () => {
    const now = new Date(2026, 11, 3, 15, 0);
    const range = ReportService.resolveRange(undefined, undefined, now);
    expect(range.from).toEqual(new Date(2026, 10, 4, 0, 0, 0, 0));
    expect(range.to).toEqual(new Date(2026, 11, 3, 23, 59, 59, 999));
  });

  it('rejeita período invertido ou maior que 1 ano', () => {
    expect(() => ReportService.resolveRange(new Date(2026, 5, 1), new Date(2026, 0, 1))).toThrow(
      ValidationError,
    );
    expect(() => ReportService.resolveRange(new Date(2024, 0, 1), new Date(2026, 0, 1))).toThrow(
      ValidationError,
    );
  });
});
