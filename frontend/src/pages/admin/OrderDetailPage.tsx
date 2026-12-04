import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { ConfirmDialog } from '../../components/ConfirmDialog';
import { LoadState } from '../../components/LoadState';
import { PageHeader } from '../../components/PageHeader';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../services/api';
import type { OrderStatus } from '../../types/api';
import {
  CHANNEL_LABEL,
  PAYMENT_LABEL,
  STATUS_ACTION,
  STATUS_LABEL,
  formatDateTime,
  formatMoney,
  formatPhone,
} from '../../utils/format';

/** O que cada mudança faz com o estoque, dito antes de confirmar. */
const EFFECT: Partial<Record<OrderStatus, string>> = {
  CONFIRMADO:
    'O estoque de todos os itens será baixado agora. Se faltar algum produto, nada é alterado.',
  CANCELADO: 'Se o pedido já estava confirmado, os produtos voltam para o estoque.',
  ENTREGUE: 'O pedido será encerrado como entregue.',
};

export function OrderDetailPage() {
  const { id = '' } = useParams();
  const { data: order, loading, error, reload } = useAsync(() => api.orders.get(id), [id]);
  const [target, setTarget] = useState<OrderStatus | null>(null);
  const { notify } = useToast();

  const whatsapp = order ? `https://wa.me/55${order.customer.phone.replace(/\D/g, '')}` : '#';

  return (
    <>
      <Link to="/painel/pedidos" className="back-link">
        Voltar para pedidos
      </Link>
      <LoadState loading={loading && !order} error={error} onRetry={reload}>
        {order ? (
          <>
            <PageHeader title={`Pedido ${order.code}`}>
              {order.nextStatuses.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={s === 'CANCELADO' ? 'btn btn--danger' : 'btn btn--primary'}
                  onClick={() => setTarget(s)}
                >
                  {STATUS_ACTION[s]}
                </button>
              ))}
            </PageHeader>

            <div className="detail">
              <section className="panel">
                <h2>Itens</h2>
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th scope="col">Produto</th>
                        <th scope="col" className="num">
                          Qtd.
                        </th>
                        <th scope="col" className="num">
                          Preço
                        </th>
                        {order.items[0]?.unitCost !== undefined ? (
                          <th scope="col" className="num">
                            Custo
                          </th>
                        ) : null}
                        <th scope="col" className="num">
                          Subtotal
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((i) => (
                        <tr key={i.productId}>
                          <td>{i.productName}</td>
                          <td className="num">{i.quantity}</td>
                          <td className="num">{formatMoney(i.unitPrice)}</td>
                          {i.unitCost !== undefined ? (
                            <td className="num">{formatMoney(i.unitCost)}</td>
                          ) : null}
                          <td className="num">{formatMoney(i.subtotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="checkout__total">
                  Total <strong>{formatMoney(order.total)}</strong>
                </p>
              </section>

              <section className="panel">
                <h2>Dados</h2>
                <dl className="facts">
                  <dt>Situação</dt>
                  <dd>
                    <StatusBadge status={order.status} />
                  </dd>
                  <dt>Cliente</dt>
                  <dd>
                    {order.customer.name}
                    <br />
                    <a href={whatsapp} target="_blank" rel="noreferrer">
                      {formatPhone(order.customer.phone)}
                    </a>
                  </dd>
                  <dt>Canal</dt>
                  <dd>{CHANNEL_LABEL[order.channel]}</dd>
                  <dt>Pagamento</dt>
                  <dd>{PAYMENT_LABEL[order.paymentMethod]}</dd>
                  <dt>Criado em</dt>
                  <dd>{formatDateTime(order.createdAt)}</dd>
                  {order.confirmedAt ? (
                    <>
                      <dt>Confirmado em</dt>
                      <dd>{formatDateTime(order.confirmedAt)}</dd>
                    </>
                  ) : null}
                  <dt>Lançado por</dt>
                  <dd>{order.createdBy?.name ?? 'Cliente, pelo site'}</dd>
                  {order.notes ? (
                    <>
                      <dt>Observações</dt>
                      <dd>{order.notes}</dd>
                    </>
                  ) : null}
                </dl>
              </section>
            </div>

            <ConfirmDialog
              open={target !== null}
              title={target ? STATUS_ACTION[target] : ''}
              message={target ? (EFFECT[target] ?? '') : ''}
              confirmLabel={target ? STATUS_ACTION[target] : ''}
              danger={target === 'CANCELADO'}
              onClose={() => setTarget(null)}
              onConfirm={async () => {
                if (!target) return;
                await api.orders.changeStatus(order.id, target);
                notify(`Pedido ${STATUS_LABEL[target].toLowerCase()}.`);
                reload();
              }}
            />
          </>
        ) : null}
      </LoadState>
    </>
  );
}
