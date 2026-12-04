/**
 * Seed com dados 100% FICTÍCIOS (marcas, clientes e pedidos inventados).
 * Nenhum dado real de clientes ou do parceiro deve entrar aqui (LGPD).
 *
 * Executar: npm run prisma:seed -w backend
 */
import 'dotenv/config';

import { PrismaClient, type Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';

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

const categories = ['Rosto', 'Olhos', 'Lábios', 'Unhas', 'Pincéis e Acessórios', 'Skincare'];
const brands = ['Aurora Beauty', 'Flor de Lis Cosméticos', 'Brilho Natural', 'Lumi Make'];
const tags = [
  'Vegano',
  'Cruelty-free',
  'À prova d’água',
  'Pele oleosa',
  'Pele seca',
  'Longa duração',
];

type SeedProduct = {
  name: string;
  category: string;
  brand: string;
  cost: number;
  stock: number;
  minStock: number;
  tags: string[];
  description: string;
};

const products: SeedProduct[] = [
  {
    name: 'Base Líquida Matte 30ml',
    category: 'Rosto',
    brand: 'Aurora Beauty',
    cost: 32.9,
    stock: 14,
    minStock: 4,
    tags: ['Pele oleosa', 'Longa duração'],
    description: 'Base de cobertura média com acabamento matte.',
  },
  {
    name: 'Corretivo Cremoso',
    category: 'Rosto',
    brand: 'Lumi Make',
    cost: 18.5,
    stock: 20,
    minStock: 5,
    tags: ['Vegano'],
    description: 'Corretivo de alta cobertura para olheiras.',
  },
  {
    name: 'Pó Compacto Translúcido',
    category: 'Rosto',
    brand: 'Brilho Natural',
    cost: 22.0,
    stock: 3,
    minStock: 5,
    tags: ['Pele oleosa'],
    description: 'Sela a maquiagem e controla o brilho.',
  },
  {
    name: 'Blush Pêssego',
    category: 'Rosto',
    brand: 'Flor de Lis Cosméticos',
    cost: 15.9,
    stock: 12,
    minStock: 3,
    tags: ['Cruelty-free'],
    description: 'Blush compacto de cor suave.',
  },
  {
    name: 'Iluminador Dourado',
    category: 'Rosto',
    brand: 'Aurora Beauty',
    cost: 24.9,
    stock: 9,
    minStock: 3,
    tags: ['Vegano', 'Cruelty-free'],
    description: 'Iluminador em pó com brilho dourado.',
  },
  {
    name: 'Máscara de Cílios Volume',
    category: 'Olhos',
    brand: 'Lumi Make',
    cost: 19.9,
    stock: 25,
    minStock: 6,
    tags: ['À prova d’água', 'Longa duração'],
    description: 'Máscara para volume e curvatura.',
  },
  {
    name: 'Delineador Líquido Preto',
    category: 'Olhos',
    brand: 'Brilho Natural',
    cost: 14.5,
    stock: 0,
    minStock: 4,
    tags: ['À prova d’água'],
    description: 'Ponta fina para traço preciso.',
  },
  {
    name: 'Paleta de Sombras Nude 12 cores',
    category: 'Olhos',
    brand: 'Aurora Beauty',
    cost: 45.0,
    stock: 7,
    minStock: 2,
    tags: ['Cruelty-free'],
    description: 'Tons neutros mate e cintilantes.',
  },
  {
    name: 'Lápis de Sobrancelha Castanho',
    category: 'Olhos',
    brand: 'Flor de Lis Cosméticos',
    cost: 9.9,
    stock: 18,
    minStock: 5,
    tags: [],
    description: 'Lápis com escovinha.',
  },
  {
    name: 'Batom Matte Vermelho',
    category: 'Lábios',
    brand: 'Lumi Make',
    cost: 16.9,
    stock: 22,
    minStock: 5,
    tags: ['Longa duração', 'Vegano'],
    description: 'Batom cremoso de acabamento matte.',
  },
  {
    name: 'Gloss Labial Rosado',
    category: 'Lábios',
    brand: 'Brilho Natural',
    cost: 12.5,
    stock: 16,
    minStock: 4,
    tags: ['Pele seca'],
    description: 'Gloss hidratante com brilho.',
  },
  {
    name: 'Lip Tint Cereja',
    category: 'Lábios',
    brand: 'Aurora Beauty',
    cost: 13.9,
    stock: 2,
    minStock: 4,
    tags: ['Longa duração'],
    description: 'Tinta labial de efeito natural.',
  },
  {
    name: 'Esmalte Nude Clássico',
    category: 'Unhas',
    brand: 'Flor de Lis Cosméticos',
    cost: 5.9,
    stock: 30,
    minStock: 8,
    tags: ['Vegano'],
    description: 'Esmalte cremoso de secagem rápida.',
  },
  {
    name: 'Kit Pincéis 7 peças',
    category: 'Pincéis e Acessórios',
    brand: 'Lumi Make',
    cost: 38.0,
    stock: 6,
    minStock: 2,
    tags: ['Vegano', 'Cruelty-free'],
    description: 'Pincéis de cerdas sintéticas para rosto e olhos.',
  },
  {
    name: 'Esponja de Maquiagem Gota',
    category: 'Pincéis e Acessórios',
    brand: 'Brilho Natural',
    cost: 7.5,
    stock: 28,
    minStock: 6,
    tags: [],
    description: 'Esponja macia para base e corretivo.',
  },
  {
    name: 'Hidratante Facial Gel 50g',
    category: 'Skincare',
    brand: 'Aurora Beauty',
    cost: 27.9,
    stock: 10,
    minStock: 3,
    tags: ['Pele oleosa', 'Vegano'],
    description: 'Hidratação leve, toque seco.',
  },
  {
    name: 'Demaquilante Bifásico 120ml',
    category: 'Skincare',
    brand: 'Flor de Lis Cosméticos',
    cost: 17.9,
    stock: 11,
    minStock: 3,
    tags: ['Pele seca'],
    description: 'Remove maquiagem à prova d’água.',
  },
  {
    name: 'Primer Facial Pré-maquiagem',
    category: 'Skincare',
    brand: 'Lumi Make',
    cost: 21.0,
    stock: 8,
    minStock: 2,
    tags: ['Pele oleosa', 'Longa duração'],
    description: 'Prepara a pele e prolonga a maquiagem.',
  },
];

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
