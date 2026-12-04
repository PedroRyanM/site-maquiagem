interface PaginationProps {
  page: number;
  totalPages: number;
  total: number;
  onChange(page: number): void;
  noun?: [singular: string, plural: string];
}

export function Pagination({
  page,
  totalPages,
  total,
  onChange,
  noun = ['item', 'itens'],
}: PaginationProps) {
  if (total === 0) return null;
  return (
    <nav className="pagination" aria-label="Paginação">
      <p className="pagination__info">
        {total} {total === 1 ? noun[0] : noun[1]}, página {page} de {totalPages}
      </p>
      <div className="pagination__buttons">
        <button
          type="button"
          className="btn btn--ghost"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          Anterior
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        >
          Próxima
        </button>
      </div>
    </nav>
  );
}
