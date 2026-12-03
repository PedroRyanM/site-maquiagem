/** Categoria, marca e tag compartilham a mesma forma ("taxonomias" do catálogo). */
export interface Taxonomy {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

export interface TaxonomyData {
  name: string;
  slug: string;
}

export type TaxonomyRef = Pick<Taxonomy, 'id' | 'name' | 'slug'>;

/** Produto completo (visão do ADMIN). Valores em reais com 2 casas. */
export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  costPrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  active: boolean;
  category: TaxonomyRef;
  brand: TaxonomyRef;
  tags: TaxonomyRef[];
  createdAt: Date;
  updatedAt: Date;
}

/** RN13: visão sem custo, usada na vitrine pública e pelo OPERADOR. */
export type ProductView = Omit<Product, 'costPrice'> & {
  costPrice?: number;
  markupPercent?: number;
  lowStock: boolean;
  available: boolean;
};

export interface CreateProductData {
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  costPrice: number;
  salePrice: number;
  minStock: number;
  active: boolean;
  categoryId: string;
  brandId: string;
  tagIds: string[];
}

export type UpdateProductData = Partial<CreateProductData>;

export type ProductSort = 'name' | 'price_asc' | 'price_desc' | 'newest';

export interface ProductFilter {
  categoryId?: string;
  categorySlug?: string;
  brandId?: string;
  tagId?: string;
  active?: boolean;
  /** ativo e com estoque > 0 */
  available?: boolean;
  /** estoque ≤ estoque mínimo */
  lowStock?: boolean;
  sort?: ProductSort;
}
