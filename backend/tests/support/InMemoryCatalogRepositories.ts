import type {
  IProductRepository,
  ITaxonomyRepository,
} from '../../src/interfaces/ICatalogRepositories.js';
import type { PageParams, Paginated } from '../../src/interfaces/pagination.js';
import type {
  CreateProductData,
  Product,
  ProductFilter,
  Taxonomy,
  TaxonomyData,
  TaxonomyRef,
  UpdateProductData,
} from '../../src/models/Catalog.js';
import { InMemoryRepository } from './InMemoryRepository.js';

type TaxonomyRow = { id: string; name: string; slug: string };

export class InMemoryTaxonomyRepository
  extends InMemoryRepository<TaxonomyRow>
  implements ITaxonomyRepository
{
  constructor(private readonly countProducts: (id: string) => number = () => 0) {
    super();
  }

  private withCount = (row: TaxonomyRow): Taxonomy => ({
    ...row,
    productCount: this.countProducts(row.id),
  });

  public async findById(id: string): Promise<Taxonomy | null> {
    const row = this.find(id);
    return row && this.withCount(row);
  }

  public async findMany(params: PageParams): Promise<Paginated<Taxonomy>> {
    const rows = this.all()
      .filter((r) => InMemoryRepository.matches(r.name, params.search))
      .sort((a, b) => a.name.localeCompare(b.name));
    const page = this.page(rows, params);
    return { ...page, items: page.items.map(this.withCount) };
  }

  public async findAll(): Promise<Taxonomy[]> {
    return this.all().map(this.withCount);
  }

  public async create(data: TaxonomyData): Promise<Taxonomy> {
    return this.withCount(this.insert(data));
  }

  public async update(id: string, data: TaxonomyData): Promise<Taxonomy> {
    return this.withCount(this.patch(id, data));
  }

  public async isSlugTaken(slug: string, ignoreId?: string): Promise<boolean> {
    return this.all().some((r) => r.slug === slug && r.id !== ignoreId);
  }

  public async existAll(ids: string[]): Promise<boolean> {
    return ids.every((id) => this.store.has(id));
  }

  public ref(id: string): TaxonomyRef {
    const row = this.find(id);
    if (!row) throw new Error(`Taxonomia ${id} inexistente`);
    return { id: row.id, name: row.name, slug: row.slug };
  }
}

type ProductRow = Omit<Product, 'category' | 'brand' | 'tags'> & {
  categoryId: string;
  brandId: string;
  tagIds: string[];
};

export class InMemoryProductRepository
  extends InMemoryRepository<ProductRow>
  implements IProductRepository
{
  /** ids de produtos que já aparecem em pedidos (preenchido pelos testes/pedidos) */
  public readonly ordered = new Set<string>();

  constructor(
    private readonly categories: InMemoryTaxonomyRepository,
    private readonly brands: InMemoryTaxonomyRepository,
    private readonly tags: InMemoryTaxonomyRepository,
  ) {
    super();
  }

  public rows(): ProductRow[] {
    return this.all();
  }

  /** Altera o estoque diretamente (usado pelos repositórios de pedidos/estoque em memória). */
  public setStock(id: string, stock: number): void {
    this.patch(id, { stock });
  }

  private toProduct = (row: ProductRow): Product => {
    const { categoryId, brandId, tagIds, ...rest } = row;
    return {
      ...rest,
      category: this.categories.ref(categoryId),
      brand: this.brands.ref(brandId),
      tags: tagIds.map((id) => this.tags.ref(id)),
    };
  };

  public async findById(id: string): Promise<Product | null> {
    const row = this.find(id);
    return row && this.toProduct(row);
  }

  public async findBySlug(slug: string): Promise<Product | null> {
    const row = this.all().find((p) => p.slug === slug);
    return row ? this.toProduct(structuredClone(row)) : null;
  }

  public async findByIds(ids: string[]): Promise<Product[]> {
    return this.all()
      .filter((p) => ids.includes(p.id))
      .map((p) => this.toProduct(structuredClone(p)));
  }

  public async findMany(params: PageParams & ProductFilter): Promise<Paginated<Product>> {
    const rows = this.all()
      .filter((p) => InMemoryRepository.matches(`${p.name} ${p.description}`, params.search))
      .filter((p) => !params.categoryId || p.categoryId === params.categoryId)
      .filter(
        (p) =>
          !params.categorySlug || this.categories.ref(p.categoryId).slug === params.categorySlug,
      )
      .filter((p) => !params.brandId || p.brandId === params.brandId)
      .filter((p) => !params.tagId || p.tagIds.includes(params.tagId))
      .filter((p) => params.active === undefined || p.active === params.active)
      .filter((p) => !params.available || (p.active && p.stock > 0))
      .filter((p) => !params.lowStock || p.stock <= p.minStock)
      .sort((a, b) => {
        switch (params.sort) {
          case 'price_asc':
            return a.salePrice - b.salePrice;
          case 'price_desc':
            return b.salePrice - a.salePrice;
          case 'newest':
            return b.createdAt.getTime() - a.createdAt.getTime();
          default:
            return a.name.localeCompare(b.name);
        }
      });
    const page = this.page(rows, params);
    return { ...page, items: page.items.map(this.toProduct) };
  }

  public async create(data: CreateProductData): Promise<Product> {
    const now = new Date();
    return this.toProduct(this.insert({ ...data, stock: 0, createdAt: now, updatedAt: now }));
  }

  public async update(id: string, data: UpdateProductData): Promise<Product> {
    return this.toProduct(this.patch(id, { ...data, updatedAt: new Date() }));
  }

  public async isSlugTaken(slug: string, ignoreId?: string): Promise<boolean> {
    return this.all().some((p) => p.slug === slug && p.id !== ignoreId);
  }

  public async hasOrders(id: string): Promise<boolean> {
    return this.ordered.has(id);
  }

  public async countLowStock(): Promise<number> {
    return this.all().filter((p) => p.active && p.stock <= p.minStock).length;
  }
}
