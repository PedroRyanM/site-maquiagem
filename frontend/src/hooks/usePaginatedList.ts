import { useCallback, useState } from 'react';

import type { ListParams } from '../services/api';
import type { Paginated } from '../types/api';
import { useAsync } from './useAsync';
import { useDebounce } from './useDebounce';

type Filters = Record<string, string | number | boolean | undefined>;

/**
 * Hook genérico de listagem: busca com debounce, filtros e paginação.
 * Qualquer tela de lista (produtos, pedidos, clientes...) usa o mesmo hook.
 */
export function usePaginatedList<T, F extends Filters = Filters>(
  fetcher: (params: ListParams, signal: AbortSignal) => Promise<Paginated<T>>,
  options: { pageSize?: number; initialFilters?: F; initialSearch?: string } = {},
) {
  const [page, setPage] = useState(1);
  const [search, setSearchState] = useState(options.initialSearch ?? '');
  const [filters, setFiltersState] = useState<F>(options.initialFilters ?? ({} as F));
  const debouncedSearch = useDebounce(search);
  const pageSize = options.pageSize ?? 10;

  const state = useAsync(
    (signal) =>
      fetcher({ page, pageSize, search: debouncedSearch || undefined, ...filters }, signal),
    [page, pageSize, debouncedSearch, JSON.stringify(filters)],
  );

  /** Mudar busca ou filtro volta para a página 1. */
  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    setPage(1);
  }, []);

  const setFilter = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setFiltersState((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  }, []);

  return { ...state, page, setPage, search, setSearch, filters, setFilter, pageSize };
}
