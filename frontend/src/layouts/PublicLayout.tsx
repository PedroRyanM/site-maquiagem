import { Link, NavLink, Outlet } from 'react-router-dom';

import { STORE } from '../config';
import { useCart } from '../contexts/CartContext';

export function PublicLayout() {
  const { count } = useCart();
  return (
    <div className="shop">
      <a className="skip" href="#conteudo">
        Pular para o conteúdo
      </a>
      <header className="shop-header">
        <Link to="/" className="wordmark">
          <img className="emblem" src="/marca/emblema.webp" alt="" width={36} height={36} />
          {STORE.name}
        </Link>
        <nav className="shop-header__nav" aria-label="Loja">
          <NavLink to="/" end>
            Produtos
          </NavLink>
          <NavLink to="/sacola" className="bag-link">
            Sacola
            <span className="bag-count" aria-label={`${count} itens`}>
              {count}
            </span>
          </NavLink>
        </nav>
      </header>

      <main id="conteudo" className="shop-main">
        <Outlet />
      </main>

      <footer className="shop-footer">
        <p>{STORE.name}. Pedidos pelo site são confirmados por WhatsApp antes da entrega.</p>
        <nav aria-label="Rodapé">
          <Link to="/privacidade">Privacidade</Link>
          {STORE.instagram ? (
            <a href={`https://instagram.com/${STORE.instagram}`} rel="noreferrer" target="_blank">
              Instagram
            </a>
          ) : null}
          <Link to="/entrar">Área da equipe</Link>
        </nav>
      </footer>
    </div>
  );
}
