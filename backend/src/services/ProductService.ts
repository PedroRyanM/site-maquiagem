import { Money } from '../domain/Money.js';
import { PricingStrategy } from '../domain/pricing/PricingStrategy.js';
import type { Role } from '../domain/types.js';
import {
  BusinessRuleError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../exceptions/index.js';
import type {
  IProductRepository,
  ITaxonomyRepository,
} from '../interfaces/ICatalogRepositories.js';
import { type Paginated, mapPage } from '../interfaces/pagination.js';
import type { Product, ProductView, UpdateProductData } from '../models/Catalog.js';
import { slugify } from '../utils/slugify.js';
import type {
  CreateProductInput,
  ListProductsQuery,
  UpdateProductInput,
} from '../validators/catalogValidators.js';

/** Quem está vendo o produto: define se o custo aparece (RN13). */
export type Viewer = Role | 'PUBLIC';

export interface PriceSuggestion {
  cost: number;
  suggestedPrice: number;
  strategy: string;
  description: string;
}

export class ProductService {
  constructor(
    private readonly products: IProductRepository,
    private readonly categories: ITaxonomyRepository,
    private readonly brands: ITaxonomyRepository,
    private readonly tags: ITaxonomyRepository,
    private readonly pricing: PricingStrategy,
  ) {}

  public async list(query: ListProductsQuery, viewer: Viewer): Promise<Paginated<ProductView>> {
    // A vitrine nunca mostra produtos inativos, mesmo que o filtro peça.
    const filters = viewer === 'PUBLIC' ? { ...query, active: true } : query;
    const page = await this.products.findMany(filters);
    return mapPage(page, (p) => this.present(p, viewer));
  }

  public async getById(id: string, viewer: Viewer): Promise<ProductView> {
    return this.present(await this.findOrFail(id), viewer);
  }

  public async getBySlug(slug: string): Promise<ProductView> {
    const product = await this.products.findBySlug(slug);
    if (!product || !product.active) throw new NotFoundError('Produto', slug);
    return this.present(product, 'PUBLIC');
  }

  /** RN07: preço sugerido pela estratégia configurada (polimorfismo). */
  public suggestPrice(cost: number): PriceSuggestion {
    const cents = this.pricing.suggest(Money.toCents(cost));
    return {
      cost,
      suggestedPrice: Money.toReais(cents),
      strategy: this.pricing.name,
      description: this.pricing.describe(),
    };
  }

  public async create(input: CreateProductInput): Promise<ProductView> {
    const slug = await this.uniqueSlug(input.name);
    await this.ensureRelations(input.categoryId, input.brandId, input.tagIds);
    const salePrice = input.salePrice ?? this.suggestPrice(input.costPrice).suggestedPrice;
    this.ensurePriceNotBelowCost(input.costPrice, salePrice);

    const created = await this.products.create({ ...input, slug, salePrice });
    return this.present(created, 'ADMIN');
  }

  public async update(id: string, input: UpdateProductInput): Promise<ProductView> {
    const current = await this.findOrFail(id);
    const data: UpdateProductData = { ...input };

    if (input.name && input.name !== current.name) {
      data.slug = await this.uniqueSlug(input.name, id);
    }
    await this.ensureRelations(input.categoryId, input.brandId, input.tagIds);
    this.ensurePriceNotBelowCost(
      input.costPrice ?? current.costPrice,
      input.salePrice ?? current.salePrice,
    );

    return this.present(await this.products.update(id, data), 'ADMIN');
  }

  /**
   * RN11: produto que já foi vendido não some do banco (os pedidos antigos apontam
   * para ele); é apenas inativado. Sem pedidos, é excluído de verdade.
   */
  public async remove(id: string): Promise<{ deleted: boolean; deactivated: boolean }> {
    await this.findOrFail(id);
    if (await this.products.hasOrders(id)) {
      await this.products.update(id, { active: false });
      return { deleted: false, deactivated: true };
    }
    await this.products.delete(id);
    return { deleted: true, deactivated: false };
  }

  /** Monta a visão do produto conforme quem está vendo (RN13). */
  public present(product: Product, viewer: Viewer): ProductView {
    const { costPrice, ...rest } = product;
    const view: ProductView = {
      ...rest,
      lowStock: product.stock <= product.minStock,
      available: product.active && product.stock > 0,
    };
    if (viewer === 'ADMIN') {
      view.costPrice = costPrice;
      view.markupPercent = PricingStrategy.markupOf(
        Money.toCents(costPrice),
        Money.toCents(product.salePrice),
      );
    }
    if (viewer === 'PUBLIC') {
      // A vitrine só precisa saber se há estoque, não quantas unidades.
      return { ...view, stock: product.stock > 0 ? 1 : 0, minStock: 0, lowStock: false };
    }
    return view;
  }

  private async findOrFail(id: string): Promise<Product> {
    const product = await this.products.findById(id);
    if (!product) throw new NotFoundError('Produto', id);
    return product;
  }

  /** RN06 */
  private ensurePriceNotBelowCost(cost: number, sale: number): void {
    if (Money.toCents(sale) < Money.toCents(cost)) {
      throw new BusinessRuleError(
        'O preço de venda não pode ser menor que o custo.',
        'PRICE_BELOW_COST',
        {
          costPrice: cost,
          salePrice: sale,
        },
      );
    }
  }

  private async uniqueSlug(name: string, ignoreId?: string): Promise<string> {
    const slug = slugify(name);
    if (!slug) throw new ValidationError('O nome precisa ter letras ou números.');
    if (await this.products.isSlugTaken(slug, ignoreId)) {
      throw new ConflictError('Já existe um produto com esse nome.');
    }
    return slug;
  }

  private async ensureRelations(
    categoryId?: string,
    brandId?: string,
    tagIds?: string[],
  ): Promise<void> {
    if (categoryId && !(await this.categories.existAll([categoryId]))) {
      throw new ValidationError('Categoria não encontrada.', [
        { field: 'categoryId', message: 'Categoria não encontrada.' },
      ]);
    }
    if (brandId && !(await this.brands.existAll([brandId]))) {
      throw new ValidationError('Marca não encontrada.', [
        { field: 'brandId', message: 'Marca não encontrada.' },
      ]);
    }
    if (tagIds && tagIds.length > 0 && !(await this.tags.existAll(tagIds))) {
      throw new ValidationError('Tag não encontrada.', [
        { field: 'tagIds', message: 'Uma ou mais tags não existem.' },
      ]);
    }
  }
}
