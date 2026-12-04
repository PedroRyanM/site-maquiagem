import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';

import { PASSWORD, type TestContext, createTestContext } from './support/testApp.js';

let ctx: TestContext;
beforeEach(async () => {
  ctx = await createTestContext();
});

describe('Autenticação', () => {
  it('faz login e não devolve o hash da senha', async () => {
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'ADMIN@teste.com ', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email: 'admin@teste.com', role: 'ADMIN' });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('senha errada e e-mail inexistente dão a mesma mensagem (401)', async () => {
    const wrong = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'admin@teste.com', password: 'errada123' });
    const missing = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'ninguem@teste.com', password: 'errada123' });
    expect(wrong.status).toBe(401);
    expect(missing.status).toBe(401);
    expect(wrong.body.error.message).toBe(missing.body.error.message);
  });

  it('a senha é guardada em hash bcrypt', async () => {
    const user = await ctx.repos.users.findByEmailWithPassword('admin@teste.com');
    expect(user?.passwordHash).not.toBe(PASSWORD);
    expect(user?.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  it('valida o corpo do login com mensagens por campo (400)', async () => {
    const res = await request(ctx.app).post('/api/auth/login').send({ email: 'x' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((d: { field: string }) => d.field)).toEqual(
      expect.arrayContaining(['email', 'password']),
    );
  });

  it('usuário desativado não entra', async () => {
    const user = await ctx.repos.users.findByEmailWithPassword('operador@teste.com');
    await ctx.repos.users.update(user!.id, { active: false });
    const res = await request(ctx.app)
      .post('/api/auth/login')
      .send({ email: 'operador@teste.com', password: PASSWORD });
    expect(res.status).toBe(401);
  });

  it('/auth/me exige token válido', async () => {
    expect((await request(ctx.app).get('/api/auth/me')).status).toBe(401);
    const bad = await request(ctx.app).get('/api/auth/me').set('Authorization', 'Bearer abc');
    expect(bad.status).toBe(401);
    const token = await ctx.tokenFor('OPERADOR');
    const ok = await request(ctx.app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(ok.status).toBe(200);
    expect(ok.body.role).toBe('OPERADOR');
  });

  it('rota inexistente responde 404 no formato padrão', async () => {
    const res = await request(ctx.app).get('/api/nao-existe');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('Perfis de acesso em /users', () => {
  it('OPERADOR recebe 403 e ADMIN recebe 200', async () => {
    const op = await ctx.tokenFor('OPERADOR');
    const admin = await ctx.tokenFor('ADMIN');
    expect(
      (await request(ctx.app).get('/api/users').set('Authorization', `Bearer ${op}`)).status,
    ).toBe(403);
    const res = await request(ctx.app).get('/api/users').set('Authorization', `Bearer ${admin}`);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ total: 2, page: 1 });
  });

  it('ADMIN cria operador; e-mail repetido dá 409; senha fraca dá 400', async () => {
    const admin = `Bearer ${await ctx.tokenFor('ADMIN')}`;
    const body = { name: 'Nova Pessoa', email: 'nova@teste.com', password: 'abc12345' };
    const created = await request(ctx.app)
      .post('/api/users')
      .set('Authorization', admin)
      .send(body);
    expect(created.status).toBe(201);
    expect(created.body.role).toBe('OPERADOR');

    const dup = await request(ctx.app).post('/api/users').set('Authorization', admin).send(body);
    expect(dup.status).toBe(409);

    const weak = await request(ctx.app)
      .post('/api/users')
      .set('Authorization', admin)
      .send({ ...body, email: 'outra@teste.com', password: '123' });
    expect(weak.status).toBe(400);
  });

  it('ADMIN não pode desativar a si mesmo (RN14)', async () => {
    const token = await ctx.tokenFor('ADMIN');
    const me = await request(ctx.app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    const res = await request(ctx.app)
      .delete(`/api/users/${me.body.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(422);
  });

  it('ADMIN desativa um operador (exclusão lógica)', async () => {
    const token = await ctx.tokenFor('ADMIN');
    const op = await ctx.repos.users.findByEmailWithPassword('operador@teste.com');
    const res = await request(ctx.app)
      .delete(`/api/users/${op!.id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.active).toBe(false);
  });
});
