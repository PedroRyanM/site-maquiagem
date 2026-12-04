import { useState } from 'react';
import { Link } from 'react-router-dom';

import { LoadState } from '../../components/LoadState';
import { PageHeader } from '../../components/PageHeader';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../services/api';
import {
  CHANNEL_LABEL,
  STATUS_LABEL,
  formatDate,
  formatMoney,
  toDateKey,
} from '../../utils/format';

const PERIODS = [
  { days: 7, label: '7 dias' },
  { days: 30, label: '30 dias' },
  { days: 90, label: '90 dias' },
];

function isoDaysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - (days - 1));
  return toDateKey(d);
}

export function DashboardPage() {
  const [days, setDays] = useState(30);
  const { data, loading, error, reload } = useAsync(
    () => api.reports.dashboard(isoDaysAgo(days), toDateKey(new Date())),
    [days],
  );

  const maxDaily = Math.max(1, ...(data?.daily.map((d) => d.revenue) ?? [0]));
  const maxChannel = Math.max(1, ...(data?.byChannel.map((c) => c.revenue) ?? [0]));

  return (
    <>
      <PageHeader title="Resumo">
        <div className="segmented" role="group" aria-label="Período">
          {PERIODS.map((p) => (
            <button
              key={p.days}
              type="button"
              aria-pressed={days === p.days}
              onClick={() => setDays(p.days)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </PageHeader>

      <LoadState loading={loading && !data} error={error} onRetry={reload}>
        {data ? (
          <div className="dashboard">
            {data.pendingOrders > 0 || data.lowStockProducts > 0 ? (
              <div className="alerts">
                {data.pendingOrders > 0 ? (
                  <Link to="/painel/pedidos?status=PENDENTE" className="alert">
                    {data.pendingOrders}{' '}
                    {data.pendingOrders === 1 ? 'pedido espera' : 'pedidos esperam'} confirmação
                  </Link>
                ) : null}
                {data.lowStockProducts > 0 ? (
                  <Link to="/painel/produtos?lowStock=true" className="alert">
                    {data.lowStockProducts}{' '}
                    {data.lowStockProducts === 1 ? 'produto está' : 'produtos estão'} com estoque
                    baixo
                  </Link>
                ) : null}
              </div>
            ) : null}

            <dl className="figures">
              <div>
                <dt>Vendido</dt>
                <dd>{formatMoney(data.sales.revenue)}</dd>
              </div>
              <div>
                <dt>Pedidos vendidos</dt>
                <dd>{data.sales.orderCount}</dd>
              </div>
              <div>
                <dt>Ticket médio</dt>
                <dd>{formatMoney(data.sales.averageTicket)}</dd>
              </div>
              <div>
                <dt>Itens vendidos</dt>
                <dd>{data.sales.itemsSold}</dd>
              </div>
              {data.sales.estimatedProfit !== undefined ? (
                <div>
                  <dt>Lucro estimado</dt>
                  <dd>
                    {formatMoney(data.sales.estimatedProfit)}
                    <small>{data.sales.profitMarginPercent}% do vendido</small>
                  </dd>
                </div>
              ) : null}
            </dl>

            <section className="panel panel--wide" aria-labelledby="daily">
              <h2 id="daily">Vendas por dia</h2>
              <p className="muted">
                {formatDate(data.period.from + 'T12:00')} a {formatDate(data.period.to + 'T12:00')}
              </p>
              <div className="bars" role="img" aria-label="Gráfico de vendas por dia">
                {data.daily.map((d) => (
                  <span
                    key={d.date}
                    className="bars__bar"
                    style={{ height: `${Math.max(2, (d.revenue / maxDaily) * 100)}%` }}
                    title={`${formatDate(d.date + 'T12:00')}: ${formatMoney(d.revenue)} (${d.orderCount} pedidos)`}
                  />
                ))}
              </div>
            </section>

            <section className="panel" aria-labelledby="channels">
              <h2 id="channels">Por canal</h2>
              {data.byChannel.length === 0 ? <p className="muted">Sem vendas no período.</p> : null}
              <ul className="hbars">
                {data.byChannel.map((c) => (
                  <li key={c.channel}>
                    <span className="hbars__label">
                      {CHANNEL_LABEL[c.channel]}
                      <span className="muted">
                        {formatMoney(c.revenue)}, {c.orderCount}{' '}
                        {c.orderCount === 1 ? 'pedido' : 'pedidos'}
                      </span>
                    </span>
                    <span className="hbars__track">
                      <span style={{ width: `${(c.revenue / maxChannel) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="panel" aria-labelledby="top">
              <h2 id="top">Mais vendidos</h2>
              {data.topProducts.length === 0 ? (
                <p className="muted">Sem vendas no período.</p>
              ) : null}
              <ol className="ranking">
                {data.topProducts.map((p) => (
                  <li key={p.productId}>
                    <span>{p.name}</span>
                    <span className="muted">
                      {p.quantity} un., {formatMoney(p.revenue)}
                    </span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="panel" aria-labelledby="status">
              <h2 id="status">Pedidos por situação</h2>
              <ul className="status-list">
                {data.ordersByStatus.map((s) => (
                  <li key={s.status}>
                    <Link to={`/painel/pedidos?status=${s.status}`}>{STATUS_LABEL[s.status]}</Link>
                    <strong>{s.count}</strong>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        ) : null}
      </LoadState>
    </>
  );
}
