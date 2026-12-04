import { NavLink, Outlet, useNavigate } from 'react-router-dom';

import { STORE } from '../config';
import { useAuth } from '../contexts/AuthContext';
import type { Role } from '../types/api';
import { ROLE_LABEL } from '../utils/format';

const LINKS: { to: string; label: string; roles?: Role[] }[] = [
  { to: '/painel', label: 'Resumo' },
  { to: '/painel/pedidos', label: 'Pedidos' },
  { to: '/painel/produtos', label: 'Produtos' },
  { to: '/painel/estoque', label: 'Estoque' },
  { to: '/painel/clientes', label: 'Clientes' },
  { to: '/painel/catalogo', label: 'Categorias e marcas', roles: ['ADMIN'] },
  { to: '/painel/usuarios', label: 'Equipe', roles: ['ADMIN'] },
];

export function AdminLayout() {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="admin">
      <a className="skip" href="#painel">
        Pular para o conteúdo
      </a>
      <aside className="admin-nav">
        <p className="admin-nav__store">
          <img className="emblem" src="/marca/emblema.webp" alt="" width={36} height={36} />
          {STORE.name}
        </p>
        <nav aria-label="Painel">
          <ul>
            {LINKS.filter((l) => !l.roles || hasRole(...l.roles)).map((link) => (
              <li key={link.to}>
                <NavLink to={link.to} end={link.to === '/painel'}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="admin-nav__user">
          <p>
            {user?.name}
            <span>{user ? ROLE_LABEL[user.role] : ''}</span>
          </p>
          <button
            type="button"
            className="btn btn--small admin-nav__logout"
            onClick={() => {
              logout();
              navigate('/entrar');
            }}
          >
            Sair
          </button>
        </div>
      </aside>
      <main id="painel" className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}
