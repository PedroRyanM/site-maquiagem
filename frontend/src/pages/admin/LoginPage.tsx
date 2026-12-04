import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';

import { Field } from '../../components/Field';
import { STORE } from '../../config';
import { useAuth } from '../../contexts/AuthContext';
import { useForm } from '../../hooks/useForm';

const schema = z.object({
  email: z.string().trim().min(1, 'Informe o e-mail.').pipe(z.email('E-mail inválido.')),
  password: z.string().min(1, 'Informe a senha.'),
});

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const from = (useLocation().state as { from?: string } | null)?.from ?? '/painel';
  const form = useForm(schema, { email: '', password: '' });

  if (user) return <Navigate to={from} replace />;

  const submit = form.handleSubmit(async ({ email, password }) => {
    await login(email, password);
    navigate(from, { replace: true });
  });

  return (
    <main className="login">
      <div className="login__art">
        <img
          className="login__logo"
          src="/marca/bellafemme.webp"
          alt={`Logo da ${STORE.name}`}
          width={820}
          height={575}
        />
      </div>
      <form className="login__form" onSubmit={submit} noValidate>
        <h1>Área da equipe</h1>
        <p className="muted">
          Entre para cuidar dos pedidos, do estoque e dos produtos de {STORE.name}.
        </p>

        {form.errors.form ? (
          <p className="form-error" role="alert">
            {form.errors.form}
          </p>
        ) : null}

        <Field label="E-mail" error={form.errors.email}>
          {(p) => (
            <input
              {...p}
              type="email"
              autoComplete="username"
              value={form.values.email}
              onChange={(e) => form.setField('email', e.target.value)}
            />
          )}
        </Field>
        <Field label="Senha" error={form.errors.password}>
          {(p) => (
            <input
              {...p}
              type="password"
              autoComplete="current-password"
              value={form.values.password}
              onChange={(e) => form.setField('password', e.target.value)}
            />
          )}
        </Field>
        <button type="submit" className="btn btn--primary" disabled={form.submitting}>
          {form.submitting ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}
