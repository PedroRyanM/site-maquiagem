import { Link, useParams } from 'react-router-dom';

import { LoadState } from '../../components/LoadState';
import { StatusBadge } from '../../components/StatusBadge';
import { STORE } from '../../config';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../services/api';
import { formatDateTime, formatMoney } from '../../utils/format';

export function ReceiptPage() {
  const { code = '' } = useParams();
  const { data, loading, error, reload } = useAsync(() => api.storefront.receipt(code), [code]);

  const whatsappUrl = STORE.whatsapp
    ? `https://wa.me/${STORE.whatsapp}?text=${encodeURIComponent(
        `Olá! Acabei de fazer o pedido ${code} pelo site.`,
      )}`
    : null;

  return (
    <LoadState loading={loading} error={error} onRetry={reload}>
      {data ? (
        <section className="receipt" aria-labelledby="receipt-title">
          <h1 id="receipt-title">Pedido recebido</h1>
          <p>
            Guarde o código abaixo. Vamos chamar você no WhatsApp para confirmar a entrega e o
            pagamento.
          </p>
          <p className="receipt__code">{data.code}</p>
          <p>
            <StatusBadge status={data.status} />{' '}
            <span className="muted">{formatDateTime(data.createdAt)}</span>
          </p>
          <ul className="receipt__items">
            {data.items.map((i) => (
              <li key={i.productName}>
                <span>
                  {i.quantity}× {i.productName}
                </span>
                <span>{formatMoney(i.subtotal)}</span>
              </li>
            ))}
          </ul>
          <p className="checkout__total">
            Total <strong>{formatMoney(data.total)}</strong>
          </p>
          <div className="receipt__actions">
            {whatsappUrl ? (
              <a className="btn btn--primary" href={whatsappUrl} target="_blank" rel="noreferrer">
                Avisar pelo WhatsApp
              </a>
            ) : null}
            <Link className="btn btn--ghost" to="/">
              Continuar comprando
            </Link>
          </div>
        </section>
      ) : null}
    </LoadState>
  );
}
