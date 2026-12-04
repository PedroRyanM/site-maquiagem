import { Link, useSearchParams } from 'react-router-dom';

import { LoadState } from '../../components/LoadState';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { SearchBox } from '../../components/SearchBox';
import { StatusBadge } from '../../components/StatusBadge';
import { usePaginatedList } from '../../hooks/usePaginatedList';
import { api } from '../../services/api';
import type { Order, OrderStatus, SalesChannel } from '../../types/api';
import { CHANNEL_LABEL, STATUS_LABEL, formatDateTime, formatMoney } from '../../utils/format';

type OrderFilters = { status?: OrderStatus; channel?: SalesChannel };

export function OrdersPage() {
  const [params] = useSearchParams();
  const list = usePaginatedList<Order, OrderFilters>((q, s) => api.orders.list(q, s), {
    initialFilters: { status: (params.get('status') as OrderStatus | null) ?? undefined },
    initialSearch: params.get('search') ?? '',
  });

  return (
    <>
      <PageHeader title="Pedidos">
        <Link to="/painel/pedidos/novo" className="btn btn--primary">
          Lançar pedido
        </Link>
      </PageHeader>

      <div className="filters">
        <SearchBox
          value={list.search}
          onChange={list.setSearch}
          placeholder="Código ou nome do cliente"
          label="Buscar pedidos"
        />
        <select
          aria-label="Situação"
          value={list.filters.status ?? ''}
          onChange={(e) =>
            list.setFilter('status', (e.target.value || undefined) as OrderStatus | undefined)
          }
        >
          <option value="">Todas as situações</option>
          {(Object.keys(STATUS_LABEL) as OrderStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <select
          aria-label="Canal"
          value={list.filters.channel ?? ''}
          onChange={(e) =>
            list.setFilter('channel', (e.target.value || undefined) as SalesChannel | undefined)
          }
        >
          <option value="">Todos os canais</option>
          {(Object.keys(CHANNEL_LABEL) as SalesChannel[]).map((c) => (
            <option key={c} value={c}>
              {CHANNEL_LABEL[c]}
            </option>
          ))}
        </select>
      </div>

      <LoadState
        loading={list.loading}
        error={list.error}
        empty={list.data ? list.data.total === 0 : undefined}
        onRetry={list.reload}
        emptyMessage={<p>Nenhum pedido encontrado.</p>}
      >
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Pedido</th>
                <th scope="col">Cliente</th>
                <th scope="col">Canal</th>
                <th scope="col">Situação</th>
                <th scope="col" className="num">
                  Total
                </th>
                <th scope="col">Data</th>
              </tr>
            </thead>
            <tbody>
              {list.data?.items.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link to={`/painel/pedidos/${o.id}`}>{o.code}</Link>
                  </td>
                  <td>{o.customer.name}</td>
                  <td>{CHANNEL_LABEL[o.channel]}</td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="num">{formatMoney(o.total)}</td>
                  <td>{formatDateTime(o.createdAt)}</td>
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
          noun={['pedido', 'pedidos']}
        />
      ) : null}
    </>
  );
}
