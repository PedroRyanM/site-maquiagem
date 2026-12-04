/**
 * Seed: catálogo com os produtos reais da revenda (nomes e fotos), mas com custos e estoques
 * FICTÍCIOS; clientes e pedidos 100% inventados.
 * Nenhum dado real de clientes deve entrar aqui (LGPD).
 *
 * Executar: npm run prisma:seed -w backend
 */
import 'dotenv/config';

import { PrismaClient, type Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';

import { brands, categories, products, tags } from './seed-data.js';

const prisma = new PrismaClient();

const MARKUP = 1.45; // mesmo padrão de PRICING_PERCENT=45 (estratégia MARKUP)

const slugify = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

const price = (cost: number): number => Math.round(cost * MARKUP * 100) / 100;

const customers = [
  { name: 'Cliente Exemplo Ana', phone: '(62) 90000-0001' },
  { name: 'Cliente Exemplo Bruna', phone: '(62) 90000-0002' },
  { name: 'Cliente Exemplo Carla', phone: '(62) 90000-0003' },
  { name: 'Cliente Exemplo Daniela', phone: '(62) 90000-0004' },
  { name: 'Cliente Exemplo Eduarda', phone: '(62) 90000-0005' },
];

async function reset(): Promise<void> {
  await prisma.stockMovement.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.product.deleteMany();
  await prisma.tag.deleteMany();
  await prisma.brand.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('O seed apaga todos os dados e não pode rodar em produção.');
  }
  await reset();

  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123';
  const operatorPassword = process.env.SEED_OPERATOR_PASSWORD ?? 'Operador@123';

  const admin = await prisma.user.create({
    data: {
      name: 'Administradora (fictícia)',
      email: 'admin@loja.local',
      passwordHash: await bcrypt.hash(adminPassword, 10),
      role: 'ADMIN',
    },
  });
  await prisma.user.create({
    data: {
      name: 'Operador (fictício)',
      email: 'operador@loja.local',
      passwordHash: await bcrypt.hash(operatorPassword, 10),
      role: 'OPERADOR',
    },
  });

  const categoryIds = new Map<string, string>();
  for (const name of categories) {
    const c = await prisma.category.create({ data: { name, slug: slugify(name) } });
    categoryIds.set(name, c.id);
  }
  const brandIds = new Map<string, string>();
  for (const name of brands) {
    const b = await prisma.brand.create({ data: { name, slug: slugify(name) } });
    brandIds.set(name, b.id);
  }
  const tagIds = new Map<string, string>();
  for (const name of tags) {
    const t = await prisma.tag.create({ data: { name, slug: slugify(name) } });
    tagIds.set(name, t.id);
  }

  const productRecords: { id: string; cost: number; sale: number; stock: number }[] = [];
  for (const p of products) {
    const sale = price(p.cost);
    const created = await prisma.product.create({
      data: {
        name: p.name,
        slug: slugify(p.name),
        description: p.description,
        imageUrl: `/produtos/${p.image}.webp`,
        costPrice: p.cost,
        salePrice: sale,
        stock: p.stock,
        minStock: p.minStock,
        category: { connect: { id: categoryIds.get(p.category)! } },
        brand: { connect: { id: brandIds.get(p.brand)! } },
        tags: { connect: p.tags.map((t) => ({ id: tagIds.get(t)! })) },
        stockMovements: {
          create: {
            type: 'ENTRADA',
            quantity: p.stock,
            balanceAfter: p.stock,
            reason: 'Estoque inicial (seed)',
            userId: admin.id,
          },
        },
      },
    });
    productRecords.push({ id: created.id, cost: p.cost, sale, stock: p.stock });
  }

  const customerIds: string[] = [];
  for (const c of customers) {
    const created = await prisma.customer.create({ data: { ...c, consentAt: new Date() } });
    customerIds.push(created.id);
  }

  // Pedidos fictícios espalhados nos últimos 60 dias, para alimentar os relatórios.
  const channels = ['SITE', 'WHATSAPP', 'INSTAGRAM', 'PRESENCIAL'] as const;
  const payments = ['PIX', 'CARTAO', 'DINHEIRO'] as const;
  const statuses = ['ENTREGUE', 'ENTREGUE', 'CONFIRMADO', 'PENDENTE', 'CANCELADO'] as const;

  for (let i = 0; i < 24; i++) {
    const status = statuses[i % statuses.length]!;
    const createdAt = new Date(Date.now() - ((i * 61) % 60) * 24 * 60 * 60 * 1000);
    const chosen = [
      productRecords[i % productRecords.length]!,
      productRecords[(i * 7 + 3) % productRecords.length]!,
    ]
      .filter((p, idx, arr) => arr.findIndex((x) => x.id === p.id) === idx)
      .filter((p) => p.stock >= 2);
    if (chosen.length === 0) continue;

    const items = chosen.map((p, idx) => ({ product: p, quantity: (i + idx) % 2 === 0 ? 1 : 2 }));
    const total = items.reduce((sum, it) => sum + it.product.sale * it.quantity, 0);
    const movesStock = status === 'CONFIRMADO' || status === 'ENTREGUE';

    // Cada pedido + baixa de estoque é gravado de forma atômica.
    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const order = await tx.order.create({
        data: {
          code: `PED-${String(i + 1).padStart(5, '0')}`,
          channel: channels[i % channels.length]!,
          paymentMethod: payments[i % payments.length]!,
          status,
          total: Math.round(total * 100) / 100,
          createdAt,
          confirmedAt: movesStock ? createdAt : null,
          customerId: customerIds[i % customerIds.length]!,
          createdById: admin.id,
          items: {
            create: items.map((it) => ({
              productId: it.product.id,
              quantity: it.quantity,
              unitPrice: it.product.sale,
              unitCost: it.product.cost,
            })),
          },
        },
      });

      if (!movesStock) return;
      for (const it of items) {
        it.product.stock -= it.quantity;
        await tx.product.update({
          where: { id: it.product.id },
          data: { stock: { decrement: it.quantity } },
        });
        await tx.stockMovement.create({
          data: {
            type: 'SAIDA',
            quantity: it.quantity,
            balanceAfter: it.product.stock,
            reason: `Pedido ${order.code}`,
            productId: it.product.id,
            orderId: order.id,
            userId: admin.id,
            createdAt,
          },
        });
      }
    });
  }

  const counts = {
    usuarios: await prisma.user.count(),
    produtos: await prisma.product.count(),
    pedidos: await prisma.order.count(),
    clientes: await prisma.customer.count(),
  };
  console.info('Seed concluído:', counts);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
