import { useSearchParams } from 'react-router-dom';

import { LoadState } from '../../components/LoadState';
import { Pagination } from '../../components/Pagination';
import { ProductCard } from '../../components/ProductCard';
import { SearchBox } from '../../components/SearchBox';
import { useAsync } from '../../hooks/useAsync';
import { usePaginatedList } from '../../hooks/usePaginatedList';
import { api } from '../../services/api';
import type { Product } from '../../types/api';
import { categoryShade } from '../../utils/swatch';

type StoreFilters = {
  categorySlug?: string;
  brandId?: string;
  tagId?: string;
  sort: string;
};

export function StorePage() {
  const [params, setParams] = useSearchParams();
  const categories = useAsync(() => api.storefront.categories(), []);
  const brands = useAsync(() => api.storefront.brands(), []);
  const tags = useAsync(() => api.storefront.tags(), []);

  const list = usePaginatedList<Product, StoreFilters>(
    (query, signal) => api.storefront.products(query, signal),
    {
      pageSize: 12,
      initialFilters: { categorySlug: params.get('categoria') ?? undefined, sort: 'name' },
    },
  );

  const chooseCategory = (slug?: string) => {
    list.setFilter('categorySlug', slug);
    setParams(slug ? { categoria: slug } : {}, { replace: true });
  };

  const activeCategory = categories.data?.find((c) => c.slug === list.filters.categorySlug);
  const page = list.data;

  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__text">
          <h1 id="hero-title">Monte sua sacola de maquiagem e receba de quem você conhece.</h1>
          <p>
            Escolha os produtos, envie o pedido e a gente confirma a entrega e o pagamento com você
            pelo WhatsApp. Aceitamos Pix, cartão e dinheiro.
          </p>
        </div>

        <nav className="palette" aria-label="Categorias">
          <button
            type="button"
            className="pan"
            aria-pressed={!list.filters.categorySlug}
            onClick={() => chooseCategory(undefined)}
          >
            <span className="pan__color pan__color--all" />
            <span className="pan__name">Tudo</span>
          </button>
          {(categories.data ?? []).map((c) => (
            <button
              key={c.id}
              type="button"
              className="pan"
              aria-pressed={list.filters.categorySlug === c.slug}
              onClick={() => chooseCategory(c.slug)}
              style={{ '--shade': categoryShade(c.slug) } as React.CSSProperties}
            >
              <span className="pan__color" />
              <span className="pan__name">{c.name}</span>
            </button>
          ))}
        </nav>
      </section>

      <section aria-labelledby="catalogo" className="catalog">
        <div className="catalog__head">
          <h2 id="catalogo">{activeCategory ? activeCategory.name : 'Todos os produtos'}</h2>
          <div className="toolbar">
            <SearchBox
              value={list.search}
              onChange={list.setSearch}
              placeholder="Buscar batom, base, marca…"
              label="Buscar produtos"
            />
            <label className="sr-only" htmlFor="brand">
              Marca
            </label>
            <select
              id="brand"
              value={list.filters.brandId ?? ''}
              onChange={(e) => list.setFilter('brandId', e.target.value || undefined)}
            >
              <option value="">Todas as marcas</option>
              {(brands.data ?? []).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <label className="sr-only" htmlFor="sort">
              Ordenar
            </label>
            <select
              id="sort"
              value={list.filters.sort}
              onChange={(e) => list.setFilter('sort', e.target.value)}
            >
              <option value="name">Nome</option>
              <option value="price_asc">Menor preço</option>
              <option value="price_desc">Maior preço</option>
              <option value="newest">Novidades</option>
            </select>
          </div>
          {tags.data && tags.data.length > 0 ? (
            <div className="chips" role="group" aria-label="Filtrar por característica">
              {tags.data.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="chip"
                  aria-pressed={list.filters.tagId === t.id}
                  onClick={() =>
                    list.setFilter('tagId', list.filters.tagId === t.id ? undefined : t.id)
                  }
                >
                  {t.name}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <LoadState
          loading={list.loading}
          error={list.error}
          empty={page ? page.total === 0 : undefined}
          onRetry={list.reload}
          emptyMessage={
            <>
              <p>Nenhum produto encontrado com esses filtros.</p>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => {
                  list.setSearch('');
                  list.setFilter('brandId', undefined);
                  list.setFilter('tagId', undefined);
                  chooseCategory(undefined);
                }}
              >
                Limpar filtros
              </button>
            </>
          }
        >
          <div className="product-grid">
            {page?.items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </LoadState>

        {page ? (
          <Pagination
            page={page.page}
            totalPages={page.totalPages}
            total={page.total}
            onChange={(n) => {
              list.setPage(n);
              document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' });
            }}
            noun={['produto', 'produtos']}
          />
        ) : null}
      </section>
    </>
  );
}
