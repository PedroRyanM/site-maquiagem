import type { ReactNode } from 'react';

interface LoadStateProps {
  loading: boolean;
  error: Error | null;
  empty?: boolean;
  emptyMessage?: ReactNode;
  onRetry?: () => void;
  children: ReactNode;
}

/** Mostra carregando, erro (com "Tentar de novo") ou vazio antes do conteúdo. */
export function LoadState({
  loading,
  error,
  empty,
  emptyMessage,
  onRetry,
  children,
}: LoadStateProps) {
  if (error) {
    return (
      <div className="state state--error" role="alert">
        <p>{error.message}</p>
        {onRetry ? (
          <button type="button" className="btn btn--ghost" onClick={onRetry}>
            Tentar de novo
          </button>
        ) : null}
      </div>
    );
  }
  if (loading && empty !== false) {
    return (
      <div className="state" aria-busy="true">
        <span className="spinner" aria-hidden="true" />
        <p>Carregando…</p>
      </div>
    );
  }
  if (empty) return <div className="state">{emptyMessage ?? <p>Nada por aqui ainda.</p>}</div>;
  return <div aria-busy={loading}>{children}</div>;
}
