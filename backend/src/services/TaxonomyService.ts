import { BusinessRuleError, ConflictError, ValidationError } from '../exceptions/index.js';
import type { ITaxonomyRepository } from '../interfaces/ICatalogRepositories.js';
import type { Taxonomy, TaxonomyData } from '../models/Catalog.js';
import { slugify } from '../utils/slugify.js';
import { CrudService } from './CrudService.js';

export interface TaxonomyInput {
  name: string;
}

/**
 * Herda o CRUD genérico de `CrudService<T>` e só acrescenta as regras próprias:
 * gerar o slug, impedir nomes repetidos e não excluir se houver produtos ligados.
 * Uma única classe atende categorias, marcas e tags (o que muda é o repositório injetado).
 */
export class TaxonomyService extends CrudService<Taxonomy, TaxonomyData> {
  private readonly taxonomies: ITaxonomyRepository;

  constructor(repository: ITaxonomyRepository, entityName: string) {
    super(repository, entityName);
    this.taxonomies = repository;
  }

  public findAll(): Promise<Taxonomy[]> {
    return this.taxonomies.findAll();
  }

  public createFromInput(input: TaxonomyInput): Promise<Taxonomy> {
    return this.create(this.toData(input));
  }

  public updateFromInput(id: string, input: TaxonomyInput): Promise<Taxonomy> {
    return this.update(id, this.toData(input));
  }

  protected override async beforeCreate(data: TaxonomyData): Promise<TaxonomyData> {
    await this.ensureUnique(data.slug);
    return data;
  }

  protected override async beforeUpdate(
    current: Taxonomy,
    data: TaxonomyData,
  ): Promise<TaxonomyData> {
    if (data.slug !== current.slug) await this.ensureUnique(data.slug, current.id);
    return data;
  }

  protected override async beforeDelete(current: Taxonomy): Promise<void> {
    if (current.productCount > 0) {
      throw new BusinessRuleError(
        `Não é possível excluir: ${current.productCount} produto(s) usam "${current.name}".`,
      );
    }
  }

  private toData({ name }: TaxonomyInput): TaxonomyData {
    const slug = slugify(name);
    if (!slug) throw new ValidationError('O nome precisa ter letras ou números.');
    return { name: name.trim(), slug };
  }

  private async ensureUnique(slug: string, ignoreId?: string): Promise<void> {
    if (await this.taxonomies.isSlugTaken(slug, ignoreId)) {
      throw new ConflictError(`Já existe ${this.entityName.toLowerCase()} com esse nome.`);
    }
  }
}
