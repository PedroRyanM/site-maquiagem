import { useState } from 'react';
import { z } from 'zod';

import { Field } from '../../components/Field';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { SearchBox } from '../../components/SearchBox';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { useForm } from '../../hooks/useForm';
import { usePaginatedList } from '../../hooks/usePaginatedList';
import { api } from '../../services/api';
import { ApiError } from '../../services/http';
import type { Role, User } from '../../types/api';
import { ROLE_LABEL } from '../../utils/format';

const password = z
  .string()
  .min(8, 'Mínimo de 8 caracteres.')
  .regex(/[A-Za-z]/, 'Use letras.')
  .regex(/\d/, 'Use números.');

const schema = z.object({
  name: z.string().trim().min(2, 'Informe o nome.'),
  email: z.string().trim().toLowerCase().pipe(z.email('E-mail inválido.')),
  password,
  role: z.enum(['ADMIN', 'OPERADOR']),
});

function NewUserForm({ onSaved }: { onSaved(): void }) {
  const { notify } = useToast();
  const form = useForm(schema, { name: '', email: '', password: '', role: 'OPERADOR' as Role });
  const v = form.values;
  const submit = form.handleSubmit(async (data) => {
    await api.users.create(data);
    notify(`Acesso criado para ${data.name}.`);
    onSaved();
  });
  return (
    <form onSubmit={submit} noValidate>
      {form.errors.form ? (
        <p className="form-error" role="alert">
          {form.errors.form}
        </p>
      ) : null}
      <Field label="Nome" error={form.errors.name}>
        {(p) => (
          <input {...p} value={v.name} onChange={(e) => form.setField('name', e.target.value)} />
        )}
      </Field>
      <Field label="E-mail" error={form.errors.email}>
        {(p) => (
          <input
            {...p}
            type="email"
            value={v.email}
            onChange={(e) => form.setField('email', e.target.value)}
          />
        )}
      </Field>
      <Field
        label="Senha provisória"
        error={form.errors.password}
        hint="8 ou mais caracteres, com letras e números. Peça para trocar no primeiro acesso."
      >
        {(p) => (
          <input
            {...p}
            type="password"
            autoComplete="new-password"
            value={v.password}
            onChange={(e) => form.setField('password', e.target.value)}
          />
        )}
      </Field>
      <Field label="Perfil" error={form.errors.role}>
        {(p) => (
          <select
            {...p}
            value={v.role}
            onChange={(e) => form.setField('role', e.target.value as Role)}
          >
            <option value="OPERADOR">{ROLE_LABEL.OPERADOR}: pedidos, clientes e estoque</option>
            <option value="ADMIN">{ROLE_LABEL.ADMIN}: tudo, inclusive custos e equipe</option>
          </select>
        )}
      </Field>
      <div className="modal__actions">
        <button type="submit" className="btn btn--primary" disabled={form.submitting}>
          Criar acesso
        </button>
      </div>
    </form>
  );
}

function PasswordForm({ user, onSaved }: { user: User; onSaved(): void }) {
  const { notify } = useToast();
  const form = useForm(z.object({ password }), { password: '' });
  const submit = form.handleSubmit(async (data) => {
    await api.users.update(user.id, data);
    notify('Senha trocada.');
    onSaved();
  });
  return (
    <form onSubmit={submit} noValidate>
      <Field label="Nova senha" error={form.errors.password ?? form.errors.form}>
        {(p) => (
          <input
            {...p}
            type="password"
            autoComplete="new-password"
            value={form.values.password}
            onChange={(e) => form.setField('password', e.target.value)}
          />
        )}
      </Field>
      <div className="modal__actions">
        <button type="submit" className="btn btn--primary" disabled={form.submitting}>
          Trocar senha
        </button>
      </div>
    </form>
  );
}

export function UsersPage() {
  const { user: me } = useAuth();
  const { notify } = useToast();
  const list = usePaginatedList<User>((q, s) => api.users.list(q, s));
  const [creating, setCreating] = useState(false);
  const [changingPassword, setChangingPassword] = useState<User | null>(null);

  const update = async (u: User, input: { role?: Role; active?: boolean }, message: string) => {
    try {
      await api.users.update(u.id, input);
      notify(message);
      list.reload();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Não foi possível salvar.', 'error');
    }
  };

  return (
    <>
      <PageHeader title="Equipe">
        <button type="button" className="btn btn--primary" onClick={() => setCreating(true)}>
          Criar acesso
        </button>
      </PageHeader>
      <div className="filters">
        <SearchBox
          value={list.search}
          onChange={list.setSearch}
          placeholder="Nome ou e-mail"
          label="Buscar pessoas"
        />
      </div>
      <LoadState loading={list.loading} error={list.error} onRetry={list.reload}>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Nome</th>
                <th scope="col">E-mail</th>
                <th scope="col">Perfil</th>
                <th scope="col">Situação</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {list.data?.items.map((u) => {
                const isMe = u.id === me?.id;
                return (
                  <tr key={u.id}>
                    <td>
                      {u.name}
                      {isMe ? <span className="muted"> (você)</span> : null}
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <select
                        aria-label={`Perfil de ${u.name}`}
                        value={u.role}
                        disabled={isMe}
                        onChange={(e) =>
                          void update(u, { role: e.target.value as Role }, 'Perfil alterado.')
                        }
                      >
                        <option value="OPERADOR">{ROLE_LABEL.OPERADOR}</option>
                        <option value="ADMIN">{ROLE_LABEL.ADMIN}</option>
                      </select>
                    </td>
                    <td>
                      {u.active ? 'Ativo' : <span className="badge badge--off">Desativado</span>}
                    </td>
                    <td className="actions">
                      <button
                        type="button"
                        className="btn btn--small btn--ghost"
                        onClick={() => setChangingPassword(u)}
                      >
                        Trocar senha
                      </button>
                      {!isMe ? (
                        <button
                          type="button"
                          className={
                            u.active ? 'btn btn--small btn--danger' : 'btn btn--small btn--ghost'
                          }
                          onClick={() =>
                            void update(
                              u,
                              { active: !u.active },
                              u.active ? 'Acesso desativado.' : 'Acesso reativado.',
                            )
                          }
                        >
                          {u.active ? 'Desativar' : 'Reativar'}
                        </button>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </LoadState>
      {list.data ? (
        <Pagination
          page={list.data.page}
          totalPages={list.data.totalPages}
          total={list.data.total}
          onChange={list.setPage}
          noun={['pessoa', 'pessoas']}
        />
      ) : null}

      <Modal title="Criar acesso" open={creating} onClose={() => setCreating(false)}>
        <NewUserForm
          onSaved={() => {
            setCreating(false);
            list.reload();
          }}
        />
      </Modal>
      <Modal
        title={`Trocar senha de ${changingPassword?.name ?? ''}`}
        open={changingPassword !== null}
        onClose={() => setChangingPassword(null)}
      >
        {changingPassword ? (
          <PasswordForm user={changingPassword} onSaved={() => setChangingPassword(null)} />
        ) : null}
      </Modal>
    </>
  );
}
