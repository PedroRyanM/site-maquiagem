import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';

import { useAuth } from '../contexts/AuthContext';
import type { Role } from '../types/api';

interface ProtectedRouteProps {
  roles?: Role[];
  children: ReactNode;
}

/** Protege as rotas do painel: sem login vai para /entrar; sem perfil, volta ao início do painel. */
export function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) {
    return (
      <div className="state" aria-busy="true">
        <span className="spinner" aria-hidden="true" />
      </div>
    );
  }
  if (!user) return <Navigate to="/entrar" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/painel" replace />;
  return <>{children}</>;
}
