import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="state">
      <h1>Página não encontrada</h1>
      <p>O endereço pode ter mudado ou o produto saiu da loja.</p>
      <Link className="btn btn--primary" to="/">
        Ver produtos
      </Link>
    </div>
  );
}
