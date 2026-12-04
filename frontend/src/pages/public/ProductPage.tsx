import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { LoadState } from '../../components/LoadState';
import { QuantityStepper } from '../../components/QuantityStepper';
import { Swatch } from '../../components/Swatch';
import { useCart } from '../../contexts/CartContext';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../services/api';
import { ApiError } from '../../services/http';
import { formatMoney } from '../../utils/format';
import { NotFoundPage } from '../NotFoundPage';

export function ProductPage() {
  const { slug = '' } = useParams();
  const {
    data: product,
    loading,
    error,
    reload,
  } = useAsync(() => api.storefront.product(slug), [slug]);
  const [quantity, setQuantity] = useState(1);
  const { dispatch } = useCart();
  const { notify } = useToast();

  if (error instanceof ApiError && error.status === 404) return <NotFoundPage />;

  return (
    <LoadState loading={loading && !product} error={error} onRetry={reload}>
      {product ? (
        <article className="product">
          <Link to={`/?categoria=${product.category.slug}`} className="back-link">
            Voltar para {product.category.name}
          </Link>
          <div className="product__layout">
            <Swatch
              name={product.name}
              imageUrl={product.imageUrl}
              size="lg"
              muted={!product.available}
            />
            <div className="product__info">
              <p className="product__brand">{product.brand.name}</p>
              <h1 className="product__name">{product.name}</h1>
              <p className="product__price">{formatMoney(product.salePrice)}</p>
              {product.description ? <p>{product.description}</p> : null}
              {product.tags.length > 0 ? (
                <ul className="chips" aria-label="Características">
                  {product.tags.map((t) => (
                    <li key={t.id} className="chip chip--static">
                      {t.name}
                    </li>
                  ))}
                </ul>
              ) : null}

              {product.available ? (
                <div className="product__buy">
                  <QuantityStepper value={quantity} onChange={setQuantity} label="Quantidade" />
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() => {
                      dispatch({
                        type: 'add',
                        quantity,
                        item: {
                          productId: product.id,
                          slug: product.slug,
                          name: product.name,
                          brand: product.brand.name,
                          price: product.salePrice,
                          imageUrl: product.imageUrl,
                        },
                      });
                      notify(`${quantity}× ${product.name} na sacola.`);
                      setQuantity(1);
                    }}
                  >
                    Adicionar à sacola
                  </button>
                </div>
              ) : (
                <p className="product__out">
                  Esgotado no momento. Volte em breve ou fale com a gente.
                </p>
              )}
            </div>
          </div>
        </article>
      ) : null}
    </LoadState>
  );
}
