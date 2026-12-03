import { NotFoundError } from '../exceptions/index.js';
import type { IRepository } from '../interfaces/IRepository.js';
import type { PageParams, Paginated } from '../interfaces/pagination.js';

/**
 * Serviço CRUD genérico e abstrato.
 *
 * Concentra o que é igual em todo cadastro simples (buscar, listar, 404) e deixa
 * "ganchos" (`beforeCreate`, `beforeUpdate`, `beforeDelete`) para cada subclasse
 * aplicar as suas regras. Usado por categorias, marcas e tags.
 */
export abstract class CrudService<T, TCreate, TUpdate = Partial<TCreate>, TFilter = object> {
  protected constructor(
    protected readonly repository: IRepository<T, TCreate, TUpdate, TFilter>,
    protected readonly entityName: string,
  ) {}

  public list(params: PageParams & TFilter): Promise<Paginated<T>> {
    return this.repository.findMany(params);
  }

  public async getById(id: string): Promise<T> {
    const entity = await this.repository.findById(id);
    if (!entity) throw new NotFoundError(this.entityName, id);
    return entity;
  }

  public async create(data: TCreate): Promise<T> {
    const prepared = await this.beforeCreate(data);
    return this.repository.create(prepared);
  }

  public async update(id: string, data: TUpdate): Promise<T> {
    const current = await this.getById(id);
    const prepared = await this.beforeUpdate(current, data);
    return this.repository.update(id, prepared);
  }

  public async delete(id: string): Promise<void> {
    const current = await this.getById(id);
    await this.beforeDelete(current);
    await this.repository.delete(id);
  }

  protected beforeCreate(data: TCreate): Promise<TCreate> {
    return Promise.resolve(data);
  }

  protected beforeUpdate(_current: T, data: TUpdate): Promise<TUpdate> {
    return Promise.resolve(data);
  }

  protected beforeDelete(_current: T): Promise<void> {
    return Promise.resolve();
  }
}
