import { useState } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';

import { ConfirmDialog } from '../../components/ConfirmDialog';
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
import type { Customer } from '../../types/api';
import { formatDate, formatPhone, maskPhone } from '../../utils/format';

const schema = z.object({
  name: z.string().trim().min(2, 'Informe o nome.'),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .pipe(z.string().regex(/^\d{10,11}$/, 'Telefone com DDD.')),
  email: z.union([z.literal(''), z.string().trim().pipe(z.email('E-mail inválido.'))]),
  consent: z.boolean().refine((v) => v, 'Confirme que o cliente autorizou (LGPD).'),
});

function CustomerForm({ customer, onSaved }: { customer: Customer | null; onSaved(): void }) {
  const { notify } = useToast();
  const form = useForm(schema, {
    name: customer?.name ?? '',
    phone: customer ? formatPhone(customer.phone) : '',
    email: customer?.email ?? '',
    consent: Boolean(customer),
  });
  const v = form.values;

  const submit = form.handleSubmit(async (data) => {
    if (customer) {
      await api.customers.update(customer.id, {
        name: data.name,
        phone: data.phone,
        email: data.email,
      });
      notify('Cliente salvo.');
    } else {
      await api.customers.create({
        name: data.name,
        phone: data.phone,
        email: data.email,
        consent: true,
      });
      notify('Cliente cadastrado.');
    }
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
      <Field label="Telefone" error={form.errors.phone}>
        {(p) => (
          <input
            {...p}
            type="tel"
            value={v.phone}
            onChange={(e) => form.setField('phone', maskPhone(e.target.value))}
          />
        )}
      </Field>
      <Field label="E-mail (opcional)" error={form.errors.email}>
        {(p) => (
          <input
            {...p}
            type="email"
            value={v.email}
            onChange={(e) => form.setField('email', e.target.value)}
          />
        )}
      </Field>
      {!customer ? (
        <label className="check">
          <input
            type="checkbox"
            checked={v.consent}
            onChange={(e) => form.setField('consent', e.target.checked)}
          />
          <span>O cliente autorizou guardar estes dados para atendimento (LGPD).</span>
        </label>
      ) : null}
      {form.errors.consent ? <p className="field__error">{form.errors.consent}</p> : null}
      <div className="modal__actions">
        <button type="submit" className="btn btn--primary" disabled={form.submitting}>
          {customer ? 'Salvar cliente' : 'Cadastrar cliente'}
        </button>
      </div>
    </form>
  );
}

export function CustomersPage() {
  const { hasRole } = useAuth();
  const isAdmin = hasRole('ADMIN');
  const { notify } = useToast();
  const list = usePaginatedList<Customer>((q, s) => api.customers.list(q, s));
  const [editing, setEditing] = useState<Customer | 'new' | null>(null);
  const [anonymizing, setAnonymizing] = useState<Customer | null>(null);
  const [removing, setRemoving] = useState<Customer | null>(null);

  return (
    <>
      <PageHeader title="Clientes">
        <button type="button" className="btn btn--primary" onClick={() => setEditing('new')}>
          Cadastrar cliente
        </button>
      </PageHeader>
      <div className="filters">
        <SearchBox
          value={list.search}
          onChange={list.setSearch}
          placeholder="Nome ou telefone"
          label="Buscar clientes"
        />
      </div>

      <LoadState
        loading={list.loading}
        error={list.error}
        empty={list.data ? list.data.total === 0 : undefined}
        onRetry={list.reload}
        emptyMessage={<p>Nenhum cliente encontrado.</p>}
      >
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Nome</th>
                <th scope="col">Telefone</th>
                <th scope="col" className="num">
                  Pedidos
                </th>
                <th scope="col">Consentimento</th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {list.data?.items.map((c) => (
                <tr key={c.id}>
                  <td>{c.anonymizedAt ? <span className="muted">{c.name}</span> : c.name}</td>
                  <td>{c.anonymizedAt ? '' : formatPhone(c.phone)}</td>
                  <td className="num">
                    {c.orderCount > 0 ? (
                      <Link to={`/painel/pedidos?search=${encodeURIComponent(c.name)}`}>
                        {c.orderCount}
                      </Link>
                    ) : (
                      0
                    )}
                  </td>
                  <td>
                    {c.anonymizedAt
                      ? `Anonimizado em ${formatDate(c.anonymizedAt)}`
                      : formatDate(c.consentAt)}
                  </td>
                  <td className="actions">
                    {!c.anonymizedAt ? (
                      <button
                        type="button"
                        className="btn btn--small btn--ghost"
                        onClick={() => setEditing(c)}
                      >
                        Editar
                      </button>
                    ) : null}
                    {isAdmin && !c.anonymizedAt ? (
                      <button
                        type="button"
                        className="btn btn--small btn--ghost"
                        onClick={() => setAnonymizing(c)}
                      >
                        Anonimizar
                      </button>
                    ) : null}
                    {isAdmin && c.orderCount === 0 ? (
                      <button
                        type="button"
                        className="btn btn--small btn--danger"
                        onClick={() => setRemoving(c)}
                      >
                        Excluir
                      </button>
                    ) : null}
                  </td>
                </tr>
              ))}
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
          noun={['cliente', 'clientes']}
        />
      ) : null}

      <Modal
        title={editing === 'new' ? 'Cadastrar cliente' : 'Editar cliente'}
        open={editing !== null}
        onClose={() => setEditing(null)}
      >
        <CustomerForm
          key={editing === 'new' ? 'new' : (editing?.id ?? 'none')}
          customer={editing === 'new' ? null : editing}
          onSaved={() => {
            setEditing(null);
            list.reload();
          }}
        />
      </Modal>

      <ConfirmDialog
        open={anonymizing !== null}
        title="Anonimizar cliente"
        message={`Os dados pessoais de ${anonymizing?.name ?? ''} serão apagados. Os pedidos continuam nos relatórios, sem identificação. Não dá para desfazer.`}
        confirmLabel="Anonimizar"
        danger
        onClose={() => setAnonymizing(null)}
        onConfirm={async () => {
          if (!anonymizing) return;
          await api.customers.anonymize(anonymizing.id);
          notify('Cliente anonimizado.');
          list.reload();
        }}
      />
      <ConfirmDialog
        open={removing !== null}
        title="Excluir cliente"
        message={`Excluir ${removing?.name ?? ''}? Não dá para desfazer.`}
        confirmLabel="Excluir cliente"
        danger
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          await api.customers.remove(removing.id);
          notify('Cliente excluído.');
          list.reload();
        }}
      />
    </>
  );
}
