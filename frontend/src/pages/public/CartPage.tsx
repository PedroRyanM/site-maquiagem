import { Link } from 'react-router-dom';

import { QuantityStepper } from '../../components/QuantityStepper';
import { Swatch } from '../../components/Swatch';
import { useCart } from '../../contexts/CartContext';
import { formatMoney } from '../../utils/format';

export function CartPage() {
  const { items, total, count, dispatch } = useCart();

  if (items.length === 0) {
    return (
      <div className="state">
        <h1>Sua sacola está vazia</h1>
        <p>Escolha seus produtos na vitrine e eles aparecem aqui.</p>
        <Link to="/" className="btn btn--primary">
          Ver produtos
        </Link>
      </div>
    );
  }

  return (
    <section className="bag" aria-labelledby="bag-title">
      <h1 id="bag-title">Sacola</h1>
      <ul className="bag__list">
        {items.map((item) => (
          <li key={item.productId} className="bag__item">
            <Swatch name={item.name} imageUrl={item.imageUrl} size="sm" />
            <div className="bag__desc">
              <Link to={`/produto/${item.slug}`}>{item.name}</Link>
              <span className="muted">{item.brand}</span>
            </div>
            <QuantityStepper
              value={item.quantity}
              onChange={(q) => dispatch({ type: 'set', productId: item.productId, quantity: q })}
              label={`Quantidade de ${item.name}`}
            />
            <span className="bag__subtotal">{formatMoney(item.price * item.quantity)}</span>
            <button
              type="button"
              className="btn btn--icon"
              aria-label={`Tirar ${item.name} da sacola`}
              onClick={() => dispatch({ type: 'remove', productId: item.productId })}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <div className="bag__summary">
        <p>
          {count} {count === 1 ? 'item' : 'itens'}
          <strong>{formatMoney(total)}</strong>
        </p>
        <p className="muted">O valor final e a entrega são confirmados com você pelo WhatsApp.</p>
        <Link to="/pedido" className="btn btn--primary">
          Continuar para o pedido
        </Link>
      </div>
    </section>
  );
}
