import type { Prisma, PrismaClient } from '@prisma/client';

import type { ITaxonomyRepository } from '../../interfaces/ICatalogRepositories.js';
import {
  type PageParams,
  type Paginated,
  paginate,
  toSkipTake,
} from '../../interfaces/pagination.js';
import type { Taxonomy, TaxonomyData } from '../../models/Catalog.js';

type Db = PrismaClient | Prisma.TransactionClient;

type Row = { id: string; name: string; slug: string; _count: { products: number } };

const select = {
  id: true,
  name: true,
  slug: true,
  _count: { select: { products: true } },
} as const;

const toTaxonomy = (row: Row): Taxonomy => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  productCount: row._count.products,
});

const searchWhere = (search?: string) =>
  search ? { name: { contains: search, mode: 'insensitive' as const } } : {};

export class PrismaCategoryRepository implements ITaxonomyRepository {
  constructor(private readonly db: Db) {}

  public async findById(id: string): Promise<Taxonomy | null> {
    const row = await this.db.category.findUnique({ where: { id }, select });
    return row && toTaxonomy(row);
  }

  public async findMany(params: PageParams): Promise<Paginated<Taxonomy>> {
    const where = searchWhere(params.search);
    const [rows, total] = await Promise.all([
      this.db.category.findMany({ where, select, orderBy: { name: 'asc' }, ...toSkipTake(params) }),
      this.db.category.count({ where }),
    ]);
    return paginate(rows.map(toTaxonomy), total, params);
  }

  public async findAll(): Promise<Taxonomy[]> {
    const rows = await this.db.category.findMany({ select, orderBy: { name: 'asc' } });
    return rows.map(toTaxonomy);
  }

  public async create(data: TaxonomyData): Promise<Taxonomy> {
    return toTaxonomy(await this.db.category.create({ data, select }));
  }

  public async update(id: string, data: TaxonomyData): Promise<Taxonomy> {
    return toTaxonomy(await this.db.category.update({ where: { id }, data, select }));
  }

  public async delete(id: string): Promise<void> {
    await this.db.category.delete({ where: { id } });
  }

  public async isSlugTaken(slug: string, ignoreId?: string): Promise<boolean> {
    return (await this.db.category.count({ where: { slug, id: { not: ignoreId } } })) > 0;
  }

  public async existAll(ids: string[]): Promise<boolean> {
    const unique = [...new Set(ids)];
    return (await this.db.category.count({ where: { id: { in: unique } } })) === unique.length;
  }
}

export class PrismaBrandRepository implements ITaxonomyRepository {
  constructor(private readonly db: Db) {}

  public async findById(id: string): Promise<Taxonomy | null> {
    const row = await this.db.brand.findUnique({ where: { id }, select });
    return row && toTaxonomy(row);
  }

  public async findMany(params: PageParams): Promise<Paginated<Taxonomy>> {
    const where = searchWhere(params.search);
    const [rows, total] = await Promise.all([
      this.db.brand.findMany({ where, select, orderBy: { name: 'asc' }, ...toSkipTake(params) }),
      this.db.brand.count({ where }),
    ]);
    return paginate(rows.map(toTaxonomy), total, params);
  }

  public async findAll(): Promise<Taxonomy[]> {
    const rows = await this.db.brand.findMany({ select, orderBy: { name: 'asc' } });
    return rows.map(toTaxonomy);
  }

  public async create(data: TaxonomyData): Promise<Taxonomy> {
    return toTaxonomy(await this.db.brand.create({ data, select }));
  }

  public async update(id: string, data: TaxonomyData): Promise<Taxonomy> {
    return toTaxonomy(await this.db.brand.update({ where: { id }, data, select }));
  }

  public async delete(id: string): Promise<void> {
    await this.db.brand.delete({ where: { id } });
  }

  public async isSlugTaken(slug: string, ignoreId?: string): Promise<boolean> {
    return (await this.db.brand.count({ where: { slug, id: { not: ignoreId } } })) > 0;
  }

  public async existAll(ids: string[]): Promise<boolean> {
    const unique = [...new Set(ids)];
    return (await this.db.brand.count({ where: { id: { in: unique } } })) === unique.length;
  }
}

export class PrismaTagRepository implements ITaxonomyRepository {
  constructor(private readonly db: Db) {}

  public async findById(id: string): Promise<Taxonomy | null> {
    const row = await this.db.tag.findUnique({ where: { id }, select });
    return row && toTaxonomy(row);
  }

  public async findMany(params: PageParams): Promise<Paginated<Taxonomy>> {
    const where = searchWhere(params.search);
    const [rows, total] = await Promise.all([
      this.db.tag.findMany({ where, select, orderBy: { name: 'asc' }, ...toSkipTake(params) }),
      this.db.tag.count({ where }),
    ]);
    return paginate(rows.map(toTaxonomy), total, params);
  }

  public async findAll(): Promise<Taxonomy[]> {
    const rows = await this.db.tag.findMany({ select, orderBy: { name: 'asc' } });
    return rows.map(toTaxonomy);
  }

  public async create(data: TaxonomyData): Promise<Taxonomy> {
    return toTaxonomy(await this.db.tag.create({ data, select }));
  }

  public async update(id: string, data: TaxonomyData): Promise<Taxonomy> {
    return toTaxonomy(await this.db.tag.update({ where: { id }, data, select }));
  }

  public async delete(id: string): Promise<void> {
    await this.db.tag.delete({ where: { id } });
  }

  public async isSlugTaken(slug: string, ignoreId?: string): Promise<boolean> {
    return (await this.db.tag.count({ where: { slug, id: { not: ignoreId } } })) > 0;
  }

  public async existAll(ids: string[]): Promise<boolean> {
    const unique = [...new Set(ids)];
    return (await this.db.tag.count({ where: { id: { in: unique } } })) === unique.length;
  }
}
