/** Parâmetros de paginação aceitos por todas as listagens. */
export interface PageParams {
  page: number;
  pageSize: number;
  search?: string;
}

/** Resposta paginada genérica: serve para produtos, pedidos, clientes... */
export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

/** Monta um `Paginated<T>` a partir dos itens da página e do total geral. */
export function paginate<T>(items: T[], total: number, params: PageParams): Paginated<T> {
  return {
    items,
    page: params.page,
    pageSize: params.pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / params.pageSize)),
  };
}

/** Converte página/tamanho em `skip`/`take` (formato do Prisma). */
export function toSkipTake(params: PageParams): { skip: number; take: number } {
  return { skip: (params.page - 1) * params.pageSize, take: params.pageSize };
}

/** Transforma o tipo de cada item mantendo a paginação. */
export function mapPage<T, U>(page: Paginated<T>, fn: (item: T) => U): Paginated<U> {
  return { ...page, items: page.items.map(fn) };
}
