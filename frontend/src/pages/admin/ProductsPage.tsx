import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadState } from '../../components/LoadState';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { SearchBox } from '../../components/SearchBox';
import { Swatch } from '../../components/Swatch';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { usePaginatedList } from '../../hooks/usePaginatedList';
import { api } from '../../services/api';
import type { Product } from '../../types/api';
import { formatMoney } from '../../utils/format';

type ProductFilters = { categoryId?: string; lowStock?: boolean; active?: boolean; sort: string };

export function ProductsPage() {
  const [params] = useSearchParams();
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const { notify } = useToast();
  const categories = useAsync(() => api.taxonomies.all('categories'), []);
  const [removing, setRemoving] = useState<Product | null>(null);
  const list = usePaginatedList<Product, ProductFilters>((q, s) => api.products.list(q, s), {
    initialFilters: { sort: 'name', lowStock: params.get('lowStock') === 'true' || undefined },
  });

  return (
    <>
      <PageHeader title="Produtos">
        {isAdmin ? (
          <Link to="/painel/produtos/novo" className="btn btn--primary">
            Cadastrar produto
          </Link>
        ) : null}
      </PageHeader>

      <div className="filters">
        <SearchBox
          value={list.search}
          onChange={list.setSearch}
          placeholder="Nome, descrição ou marca"
          label="Buscar produtos"
        />
        <select
          aria-label="Categoria"
          value={list.filters.categoryId ?? ''}
          onChange={(e) => list.setFilter('categoryId', e.target.value || undefined)}
        >
          <option value="">Todas as categorias</option>
          {(categories.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Situação"
          value={list.filters.active === undefined ? '' : String(list.filters.active)}
          onChange={(e) =>
            list.setFilter('active', e.target.value === '' ? undefined : e.target.value === 'true')
          }
        >
          <option value="">Ativos e inativos</option>
          <option value="true">Só ativos</option>
          <option value="false">Só inativos</option>
        </select>
        <label className="check check--inline">
          <input
            type="checkbox"
            checked={Boolean(list.filters.lowStock)}
            onChange={(e) => list.setFilter('lowStock', e.target.checked || undefined)}
          />
          Estoque baixo
        </label>
      </div>

      <LoadState
        loading={list.loading}
        error={list.error}
        empty={list.data ? list.data.total === 0 : undefined}
        onRetry={list.reload}
        emptyMessage={<p>Nenhum produto encontrado.</p>}
      >
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Produto</th>
                <th scope="col">Categoria</th>
                {isAdmin ? (
                  <th scope="col" className="num">
                    Custo
                  </th>
                ) : null}
                <th scope="col" className="num">
                  Preço
                </th>
                <th scope="col" className="num">
                  Estoque
                </th>
                {isAdmin ? <th scope="col">Ações</th> : null}
              </tr>
            </thead>
            <tbody>
              {list.data?.items.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className="cell-product">
                      <Swatch name={p.name} imageUrl={p.imageUrl} size="sm" muted={!p.active} />
                      <span>
                        {p.name}
                        <span className="muted">{p.brand.name}</span>
                      </span>
                    </span>
                  </td>
                  <td>{p.category.name}</td>
                  {isAdmin ? (
                    <td className="num">
                      {p.costPrice !== undefined ? formatMoney(p.costPrice) : ''}
                    </td>
                  ) : null}
                  <td className="num">{formatMoney(p.salePrice)}</td>
                  <td className="num">
                    {p.stock}{' '}
                    {!p.active ? (
                      <span className="badge badge--off">Inativo</span>
                    ) : p.lowStock ? (
                      <span className="badge badge--low">Baixo</span>
                    ) : null}
                  </td>
                  {isAdmin ? (
                    <td className="actions">
                      <Link className="btn btn--small btn--ghost" to={`/painel/produtos/${p.id}`}>
                        Editar
                      </Link>
                      <button
                        type="button"
                        className="btn btn--small btn--danger"
                        onClick={() => setRemoving(p)}
                      >
                        Excluir
                      </button>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </LoadState>
      {list.data ? (
        <Pagination
          page={list.data.page}
          totalPages={list.data.totalPages}
          total={list.data.total}
          onChange={list.setPage}
          noun={['produto', 'produtos']}
        />
      ) : null}

      <ConfirmDialog
        open={removing !== null}
        title="Excluir produto"
        message={`Excluir "${removing?.name ?? ''}"? Se ele já foi vendido, fica apenas inativo para não perder o histórico dos pedidos.`}
        confirmLabel="Excluir produto"
        danger
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          const result = await api.products.remove(removing.id);
          notify(result.deleted ? 'Produto excluído.' : 'Produto já vendido: foi inativado.');
          list.reload();
        }}
      />
    </>
  );
}
