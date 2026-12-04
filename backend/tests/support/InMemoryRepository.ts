import { randomUUID } from 'node:crypto';

import { NotFoundError } from '../../src/exceptions/index.js';
import type { PageParams, Paginated } from '../../src/interfaces/pagination.js';
import { paginate } from '../../src/interfaces/pagination.js';

/**
 * Base genérica para os repositórios em memória usados nos testes.
 * Permite testar serviços e rotas sem PostgreSQL.
 */
export abstract class InMemoryRepository<T extends { id: string }> {
  protected readonly store = new Map<string, T>();

  public all(): T[] {
    return [...this.store.values()];
  }

  protected find(id: string): T | null {
    const item = this.store.get(id);
    return item ? structuredClone(item) : null;
  }

  public async delete(id: string): Promise<void> {
    if (!this.store.delete(id)) throw new NotFoundError('Registro', id);
  }

  /** Snapshot e restauração: simulam o rollback de uma transação. */
  public snapshot(): Map<string, T> {
    return new Map([...this.store].map(([k, v]) => [k, structuredClone(v)]));
  }

  public restore(snapshot: Map<string, T>): void {
    this.store.clear();
    for (const [k, v] of snapshot) this.store.set(k, v);
  }

  protected insert(item: Omit<T, 'id'> & { id?: string }): T {
    const entity = { ...item, id: item.id ?? randomUUID() } as T;
    this.store.set(entity.id, entity);
    return structuredClone(entity);
  }

  protected patch(id: string, data: Partial<T>): T {
    const current = this.store.get(id);
    if (!current) throw new NotFoundError('Registro', id);
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
    const next = { ...current, ...clean } as T;
    this.store.set(id, next);
    return structuredClone(next);
  }

  protected page(items: T[], params: PageParams): Paginated<T> {
    const start = (params.page - 1) * params.pageSize;
    return paginate(
      items.slice(start, start + params.pageSize).map((i) => structuredClone(i)),
      items.length,
      params,
    );
  }

  protected static matches(text: string, search?: string): boolean {
    return !search || text.toLowerCase().includes(search.toLowerCase());
  }
}
