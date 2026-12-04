import type { PageParams, Paginated } from './pagination.js';

/**
 * Contrato genérico de repositório (generics).
 *
 * @typeParam T        entidade retornada
 * @typeParam TCreate  dados para criar
 * @typeParam TUpdate  dados para atualizar
 * @typeParam TFilter  filtros extras da listagem (além de página e busca)
 *
 * Os serviços dependem desta interface, nunca do Prisma. Assim os testes usam
 * implementações em memória e o banco pode ser trocado sem mexer nas regras.
 */
export interface IRepository<T, TCreate, TUpdate = Partial<TCreate>, TFilter = object> {
  findById(id: string): Promise<T | null>;
  findMany(params: PageParams & TFilter): Promise<Paginated<T>>;
  create(data: TCreate): Promise<T>;
  update(id: string, data: TUpdate): Promise<T>;
  delete(id: string): Promise<void>;
}
