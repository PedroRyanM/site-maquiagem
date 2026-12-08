import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

import { type TestContext, createTestContext, seedCatalog } from './support/testApp.js';

let ctx: TestContext;
let seed: Awaited<ReturnType<typeof seedCatalog>>;

beforeEach(async () => {
  ctx = await createTestContext();
  seed = await seedCatalog(ctx.repos);
});

const newProduct = () => ({
  name: 'Gloss Rosado',
  costPrice: 10,
  categoryId: seed.category.id,
  brandId: seed.brand.id,
  tagIds: [seed.tag.id],
});

describe('Cadastro de produtos', () => {
  it('sem preço de venda usa o preço sugerido pela estratégia (RN07)', async () => {
    const res = await request(ctx.app)
      .post('/api/products')
      .set(await ctx.auth('ADMIN'))
      .send(newProduct());
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ slug: 'gloss-rosado', salePrice: 14.5, markupPercent: 45 });
    expect(res.body.tags).toEqual([{ id: seed.tag.id, name: 'Vegano', slug: 'vegano' }]);
  });

  it('rejeita preço de venda menor que o custo (RN06)', async () => {
    const res = await request(ctx.app)
      .post('/api/products')
      .set(await ctx.auth('ADMIN'))
      .send({ ...newProduct(), salePrice: 9.99 });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('PRICE_BELOW_COST');
  });

  it('valida campos e relacionamentos', async () => {
    const headers = await ctx.auth('ADMIN');
    const invalid = await request(ctx.app)
      .post('/api/products')
      .set(headers)
      .send({ name: 'X', costPrice: -1, categoryId: 'abc' });
    expect(invalid.status).toBe(400);
    const fields = invalid.body.error.details.map((d: { field: string }) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'costPrice', 'categoryId', 'brandId']));

    const missingCategory = await request(ctx.app)
      .post('/api/products')
      .set(headers)
      .send({ ...newProduct(), categoryId: crypto.randomUUID() });
    expect(missingCategory.status).toBe(400);
  });

  it('aceita foto do próprio site ou https e recusa outros endereços', async () => {
    const headers = await ctx.auth('ADMIN');
    const ok = await request(ctx.app)
      .post('/api/products')
      .set(headers)
      .send({ ...newProduct(), imageUrl: '/produtos/gloss-rosado.webp' });
    expect(ok.status).toBe(201);
    expect(ok.body.imageUrl).toBe('/produtos/gloss-rosado.webp');

    for (const imageUrl of ['javascript:alert(1)', 'http://site.com/a.jpg', '/../etc/passwd']) {
      const bad = await request(ctx.app)
        .post('/api/products')
        .set(headers)
        .send({ ...newProduct(), name: 'Outro Gloss', imageUrl });
      expect(bad.status).toBe(400);
    }
  });

  it('nome duplicado gera conflito (409)', async () => {
    const res = await request(ctx.app)
      .post('/api/products')
      .set(await ctx.auth('ADMIN'))
      .send({ ...newProduct(), name: 'Batom Matte' });
    expect(res.status).toBe(409);
  });

  it('OPERADOR não cadastra produtos e não vê custo (RN13)', async () => {
    const headers = await ctx.auth('OPERADOR');
    expect(
      (await request(ctx.app).post('/api/products').set(headers).send(newProduct())).status,
    ).toBe(403);
    const list = await request(ctx.app).get('/api/products').set(headers);
    expect(list.status).toBe(200);
    expect(list.body.items[0].costPrice).toBeUndefined();
    expect(list.body.items[0].stock).toBe(10);
  });

  it('atualiza tags (N:N) e preço', async () => {
    const tag2 = await ctx.repos.tags.create({ name: 'Longa duração', slug: 'longa-duracao' });
    const res = await request(ctx.app)
      .patch(`/api/products/${seed.product.id}`)
      .set(await ctx.auth('ADMIN'))
      .send({ tagIds: [seed.tag.id, tag2.id], salePrice: 19.9 });
    expect(res.status).toBe(200);
    expect(res.body.tags).toHaveLength(2);
    expect(res.body.salePrice).toBe(19.9);
  });

  it('produto com pedidos é inativado em vez de excluído (RN11)', async () => {
    const headers = await ctx.auth('ADMIN');
    ctx.repos.products.ordered.add(seed.product.id);
    const res = await request(ctx.app).delete(`/api/products/${seed.product.id}`).set(headers);
    expect(res.body).toEqual({ deleted: false, deactivated: true });
    expect((await ctx.repos.products.findById(seed.product.id))?.active).toBe(false);
  });

  it('produto sem pedidos é excluído', async () => {
    const res = await request(ctx.app)
      .delete(`/api/products/${seed.product.id}`)
      .set(await ctx.auth('ADMIN'));
    expect(res.body).toEqual({ deleted: true, deactivated: false });
  });

  it('sugere preço pela API', async () => {
    const res = await request(ctx.app)
      .get('/api/products/price-suggestion?cost=32.90')
      .set(await ctx.auth('ADMIN'));
    expect(res.body).toMatchObject({ suggestedPrice: 47.71, strategy: 'MARKUP' });
  });
});

describe('Listagem com busca, filtros e paginação', () => {
  beforeEach(async () => {
    for (let i = 1; i <= 12; i++) {
      await ctx.repos.products.create({
        ...newProduct(),
        name: `Sombra ${String(i).padStart(2, '0')}`,
        slug: `sombra-${i}`,
        description: '',
        imageUrl: null,
        salePrice: 10 + i,
        minStock: 0,
        active: i !== 12,
      });
    }
  });

  it('pagina e busca sem diferenciar maiúsculas', async () => {
    const headers = await ctx.auth('ADMIN');
    const res = await request(ctx.app)
      .get('/api/products?search=SOMBRA&page=2&pageSize=5')
      .set(headers);
    expect(res.body).toMatchObject({ total: 12, page: 2, pageSize: 5, totalPages: 3 });
    expect(res.body.items[0].name).toBe('Sombra 06');
  });

  it('ordena por preço e filtra por tag', async () => {
    const headers = await ctx.auth('ADMIN');
    const res = await request(ctx.app)
      .get(`/api/products?sort=price_desc&tagId=${seed.tag.id}&pageSize=3`)
      .set(headers);
    expect(res.body.items.map((p: { salePrice: number }) => p.salePrice)).toEqual([22, 21, 20]);
  });

  it('filtra estoque baixo', async () => {
    ctx.repos.products.setStock(seed.product.id, 1);
    const res = await request(ctx.app)
      .get('/api/products?lowStock=true&search=batom')
      .set(await ctx.auth('OPERADOR'));
    expect(res.body.total).toBe(1);
    expect(res.body.items[0].lowStock).toBe(true);
  });

  it('pageSize acima do limite é rejeitado', async () => {
    const res = await request(ctx.app)
      .get('/api/products?pageSize=1000')
      .set(await ctx.auth('ADMIN'));
    expect(res.status).toBe(400);
  });
});

describe('Vitrine pública', () => {
  it('lista sem login, sem custo e sem inativos', async () => {
    await ctx.repos.products.update(seed.product.id, { active: false });
    const res = await request(ctx.app).get('/api/public/products?active=false');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
  });

  it('mostra detalhes pelo slug sem expor custo nem quantidade exata', async () => {
    const res = await request(ctx.app).get('/api/public/products/batom-matte');
    expect(res.status).toBe(200);
    expect(res.body.costPrice).toBeUndefined();
    expect(res.body.stock).toBe(1);
    expect(res.body.available).toBe(true);
  });

  it('esgotado aparece como indisponível (HU02)', async () => {
    ctx.repos.products.setStock(seed.product.id, 0);
    const res = await request(ctx.app).get('/api/public/products/batom-matte');
    expect(res.body.available).toBe(false);
  });

  it('lista categorias, marcas e tags', async () => {
    const res = await request(ctx.app).get('/api/public/categories');
    expect(res.body).toEqual([expect.objectContaining({ name: 'Lábios', productCount: 1 })]);
  });
});

describe('Categorias, marcas e tags (CrudService genérico)', () => {
  it('ADMIN cria categoria com slug; nome repetido dá 409', async () => {
    const headers = await ctx.auth('ADMIN');
    const res = await request(ctx.app).post('/api/categories').set(headers).send({ name: 'Olhos' });
    expect(res.status).toBe(201);
    expect(res.body.slug).toBe('olhos');
    const dup = await request(ctx.app).post('/api/categories').set(headers).send({ name: 'olhos' });
    expect(dup.status).toBe(409);
  });

  it('não exclui marca com produtos', async () => {
    const res = await request(ctx.app)
      .delete(`/api/brands/${seed.brand.id}`)
      .set(await ctx.auth('ADMIN'));
    expect(res.status).toBe(422);
  });

  it('exclui tag sem produtos (204)', async () => {
    const tag = await ctx.repos.tags.create({ name: 'Nova', slug: 'nova' });
    const res = await request(ctx.app)
      .delete(`/api/tags/${tag.id}`)
      .set(await ctx.auth('ADMIN'));
    expect(res.status).toBe(204);
  });

  it('OPERADOR só lê', async () => {
    const headers = await ctx.auth('OPERADOR');
    expect((await request(ctx.app).get('/api/brands').set(headers)).status).toBe(200);
    expect(
      (await request(ctx.app).post('/api/brands').set(headers).send({ name: 'X Y' })).status,
    ).toBe(403);
  });
});
