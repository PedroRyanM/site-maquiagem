import type { Prisma, PrismaClient } from '@prisma/client';

import type { IProductRepository } from '../../interfaces/ICatalogRepositories.js';
import {
  type PageParams,
  type Paginated,
  paginate,
  toSkipTake,
} from '../../interfaces/pagination.js';
import type {
  CreateProductData,
  Product,
  ProductFilter,
  ProductSort,
  UpdateProductData,
} from '../../models/Catalog.js';

type Db = PrismaClient | Prisma.TransactionClient;

const include = {
  category: { select: { id: true, name: true, slug: true } },
  brand: { select: { id: true, name: true, slug: true } },
  tags: { select: { id: true, name: true, slug: true }, orderBy: { name: 'asc' } },
} satisfies Prisma.ProductInclude;

type ProductRow = Prisma.ProductGetPayload<{ include: typeof include }>;

/** Converte a linha do Prisma (Decimal) para a entidade do domínio (number). */
export const toProduct = (row: ProductRow): Product => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  description: row.description,
  imageUrl: row.imageUrl,
  costPrice: Number(row.costPrice),
  salePrice: Number(row.salePrice),
  stock: row.stock,
  minStock: row.minStock,
  active: row.active,
  category: row.category,
  brand: row.brand,
  tags: row.tags,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const orderBy: Record<ProductSort, Prisma.ProductOrderByWithRelationInput> = {
  name: { name: 'asc' },
  price_asc: { salePrice: 'asc' },
  price_desc: { salePrice: 'desc' },
  newest: { createdAt: 'desc' },
};

export class PrismaProductRepository implements IProductRepository {
  constructor(private readonly db: Db) {}

  public async findById(id: string): Promise<Product | null> {
    const row = await this.db.product.findUnique({ where: { id }, include });
    return row && toProduct(row);
  }

  public async findBySlug(slug: string): Promise<Product | null> {
    const row = await this.db.product.findUnique({ where: { slug }, include });
    return row && toProduct(row);
  }

  public async findByIds(ids: string[]): Promise<Product[]> {
    const rows = await this.db.product.findMany({ where: { id: { in: ids } }, include });
    return rows.map(toProduct);
  }

  public async findMany(params: PageParams & ProductFilter): Promise<Paginated<Product>> {
    const where = this.buildWhere(params);
    const [rows, total] = await Promise.all([
      this.db.product.findMany({
        where,
        include,
        orderBy: [orderBy[params.sort ?? 'name'], { id: 'asc' }],
        ...toSkipTake(params),
      }),
      this.db.product.count({ where }),
    ]);
    return paginate(rows.map(toProduct), total, params);
  }

  public async create(data: CreateProductData): Promise<Product> {
    const { tagIds, categoryId, brandId, ...fields } = data;
    const row = await this.db.product.create({
      data: {
        ...fields,
        category: { connect: { id: categoryId } },
        brand: { connect: { id: brandId } },
        tags: { connect: tagIds.map((id) => ({ id })) },
      },
      include,
    });
    return toProduct(row);
  }

  public async update(id: string, data: UpdateProductData): Promise<Product> {
    const { tagIds, categoryId, brandId, ...fields } = data;
    const row = await this.db.product.update({
      where: { id },
      data: {
        ...fields,
        ...(categoryId && { category: { connect: { id: categoryId } } }),
        ...(brandId && { brand: { connect: { id: brandId } } }),
        // N:N: substitui o conjunto de tags pelo informado
        ...(tagIds && { tags: { set: tagIds.map((tagId) => ({ id: tagId })) } }),
      },
      include,
    });
    return toProduct(row);
  }

  public async delete(id: string): Promise<void> {
    await this.db.product.delete({ where: { id } });
  }

  public async isSlugTaken(slug: string, ignoreId?: string): Promise<boolean> {
    return (await this.db.product.count({ where: { slug, id: { not: ignoreId } } })) > 0;
  }

  public async hasOrders(id: string): Promise<boolean> {
    return (await this.db.orderItem.count({ where: { productId: id } })) > 0;
  }

  public countLowStock(): Promise<number> {
    return this.db.product.count({
      where: { active: true, stock: { lte: this.lowStockRef() } },
    });
  }

  /** Referência a outra coluna (stock ≤ min_stock) — recurso "field reference" do Prisma. */
  private lowStockRef() {
    return this.db.product.fields.minStock;
  }

  private buildWhere(f: PageParams & ProductFilter): Prisma.ProductWhereInput {
    const and: Prisma.ProductWhereInput[] = [];
    if (f.search) {
      and.push({
        OR: [
          { name: { contains: f.search, mode: 'insensitive' } },
          { description: { contains: f.search, mode: 'insensitive' } },
          { brand: { name: { contains: f.search, mode: 'insensitive' } } },
        ],
      });
    }
    if (f.categoryId) and.push({ categoryId: f.categoryId });
    if (f.categorySlug) and.push({ category: { slug: f.categorySlug } });
    if (f.brandId) and.push({ brandId: f.brandId });
    if (f.tagId) and.push({ tags: { some: { id: f.tagId } } });
    if (f.active !== undefined) and.push({ active: f.active });
    if (f.available) and.push({ active: true, stock: { gt: 0 } });
    if (f.lowStock) and.push({ stock: { lte: this.lowStockRef() } });
    return { AND: and };
  }
}
