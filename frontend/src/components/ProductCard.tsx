import { Link } from 'react-router-dom';

import { useCart } from '../contexts/CartContext';
import { useToast } from '../contexts/ToastContext';
import type { Product } from '../types/api';
import { formatMoney } from '../utils/format';
import { Swatch } from './Swatch';

export function ProductCard({ product }: { product: Product }) {
  const { dispatch } = useCart();
  const { notify } = useToast();

  const add = () => {
    dispatch({
      type: 'add',
      quantity: 1,
      item: {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        brand: product.brand.name,
        price: product.salePrice,
        imageUrl: product.imageUrl,
      },
    });
    notify(`${product.name} foi para a sacola.`);
  };

  return (
    <article className={`product-card${product.available ? '' : ' product-card--out'}`}>
      <Link to={`/produto/${product.slug}`} className="product-card__link">
        <Swatch name={product.name} imageUrl={product.imageUrl} muted={!product.available} />
        <span className="product-card__brand">{product.brand.name}</span>
        <h3 className="product-card__name">{product.name}</h3>
      </Link>
      <div className="product-card__buy">
        <span className="product-card__price">{formatMoney(product.salePrice)}</span>
        {product.available ? (
          <button
            type="button"
            className="btn btn--small btn--ghost"
            onClick={add}
            aria-label={`Adicionar ${product.name} à sacola`}
          >
            Adicionar
          </button>
        ) : (
          <span className="product-card__out">Esgotado</span>
        )}
      </div>
    </article>
  );
}
