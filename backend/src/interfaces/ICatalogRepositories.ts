import type {
  CreateProductData,
  Product,
  ProductFilter,
  Taxonomy,
  TaxonomyData,
  UpdateProductData,
} from '../models/Catalog.js';
import type { IRepository } from './IRepository.js';

/**
 * Repositório genérico das taxonomias. Categoria, marca e tag usam a MESMA interface;
 * só a implementação muda (cada uma fala com uma tabela).
 */
export interface ITaxonomyRepository extends IRepository<Taxonomy, TaxonomyData> {
  /** true se já existe outro registro com o mesmo slug */
  isSlugTaken(slug: string, ignoreId?: string): Promise<boolean>;
  findAll(): Promise<Taxonomy[]>;
  existAll(ids: string[]): Promise<boolean>;
}

export interface IProductRepository extends IRepository<
  Product,
  CreateProductData,
  UpdateProductData,
  ProductFilter
> {
  findBySlug(slug: string): Promise<Product | null>;
  findByIds(ids: string[]): Promise<Product[]>;
  isSlugTaken(slug: string, ignoreId?: string): Promise<boolean>;
  hasOrders(id: string): Promise<boolean>;
  countLowStock(): Promise<number>;
}
