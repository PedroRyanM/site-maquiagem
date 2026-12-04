import { useState } from 'react';
import { z } from 'zod';

import { ConfirmDialog } from '../../components/ConfirmDialog';
import { Field } from '../../components/Field';
import { LoadState } from '../../components/LoadState';
import { Modal } from '../../components/Modal';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { SearchBox } from '../../components/SearchBox';
import { useToast } from '../../contexts/ToastContext';
import { useForm } from '../../hooks/useForm';
import { usePaginatedList } from '../../hooks/usePaginatedList';
import { type TaxonomyKind, api } from '../../services/api';
import type { Taxonomy } from '../../types/api';

const KINDS: { kind: TaxonomyKind; label: string; singular: string; hint: string }[] = [
  {
    kind: 'categories',
    label: 'Categorias',
    singular: 'categoria',
    hint: 'Viram os pans da paleta na vitrine.',
  },
  {
    kind: 'brands',
    label: 'Marcas',
    singular: 'marca',
    hint: 'Aparecem no filtro de marcas da vitrine.',
  },
  {
    kind: 'tags',
    label: 'Características',
    singular: 'característica',
    hint: 'Ex.: vegano, à prova d’água.',
  },
];

const schema = z.object({ name: z.string().trim().min(2, 'Mínimo de 2 caracteres.').max(60) });

function NameForm({
  item,
  kind,
  onSaved,
}: {
  item: Taxonomy | null;
  kind: (typeof KINDS)[number];
  onSaved(): void;
}) {
  const { notify } = useToast();
  const form = useForm(schema, { name: item?.name ?? '' });
  const submit = form.handleSubmit(async ({ name }) => {
    if (item) await api.taxonomies.update(kind.kind, item.id, name);
    else await api.taxonomies.create(kind.kind, name);
    notify(
      item
        ? 'Nome salvo.'
        : `${kind.singular[0]!.toUpperCase()}${kind.singular.slice(1)} cadastrada.`,
    );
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
          <input
            {...p}
            value={form.values.name}
            onChange={(e) => form.setField('name', e.target.value)}
          />
        )}
      </Field>
      <div className="modal__actions">
        <button type="submit" className="btn btn--primary" disabled={form.submitting}>
          {item ? 'Salvar nome' : `Cadastrar ${kind.singular}`}
        </button>
      </div>
    </form>
  );
}

function TaxonomyList({ kind }: { kind: (typeof KINDS)[number] }) {
  const { notify } = useToast();
  const list = usePaginatedList<Taxonomy>((q, s) => api.taxonomies.list(kind.kind, q, s));
  const [editing, setEditing] = useState<Taxonomy | 'new' | null>(null);
  const [removing, setRemoving] = useState<Taxonomy | null>(null);

  return (
    <section aria-label={kind.label}>
      <p className="muted">{kind.hint}</p>
      <div className="filters">
        <SearchBox
          value={list.search}
          onChange={list.setSearch}
          placeholder={`Buscar ${kind.singular}`}
        />
        <button type="button" className="btn btn--primary" onClick={() => setEditing('new')}>
          Cadastrar {kind.singular}
        </button>
      </div>
      <LoadState
        loading={list.loading}
        error={list.error}
        empty={list.data ? list.data.total === 0 : undefined}
        onRetry={list.reload}
        emptyMessage={<p>Nenhuma {kind.singular} cadastrada.</p>}
      >
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Nome</th>
                <th scope="col" className="num">
                  Produtos
                </th>
                <th scope="col">Ações</th>
              </tr>
            </thead>
            <tbody>
              {list.data?.items.map((t) => (
                <tr key={t.id}>
                  <td>{t.name}</td>
                  <td className="num">{t.productCount}</td>
                  <td className="actions">
                    <button
                      type="button"
                      className="btn btn--small btn--ghost"
                      onClick={() => setEditing(t)}
                    >
                      Renomear
                    </button>
                    <button
                      type="button"
                      className="btn btn--small btn--danger"
                      disabled={t.productCount > 0}
                      title={t.productCount > 0 ? 'Há produtos ligados a ela' : undefined}
                      onClick={() => setRemoving(t)}
                    >
                      Excluir
                    </button>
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
        />
      ) : null}

      <Modal
        title={editing === 'new' ? `Cadastrar ${kind.singular}` : 'Renomear'}
        open={editing !== null}
        onClose={() => setEditing(null)}
      >
        <NameForm
          key={editing === 'new' ? 'new' : (editing?.id ?? 'none')}
          kind={kind}
          item={editing === 'new' ? null : editing}
          onSaved={() => {
            setEditing(null);
            list.reload();
          }}
        />
      </Modal>
      <ConfirmDialog
        open={removing !== null}
        title={`Excluir ${kind.singular}`}
        message={`Excluir "${removing?.name ?? ''}"?`}
        confirmLabel="Excluir"
        danger
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          await api.taxonomies.remove(kind.kind, removing.id);
          notify('Excluído.');
          list.reload();
        }}
      />
    </section>
  );
}

export function TaxonomiesPage() {
  const [active, setActive] = useState(0);
  const kind = KINDS[active]!;
  return (
    <>
      <PageHeader title="Categorias e marcas" />
      <div className="tabs" role="tablist" aria-label="Tipo de cadastro">
        {KINDS.map((k, i) => (
          <button
            key={k.kind}
            type="button"
            role="tab"
            aria-selected={i === active}
            onClick={() => setActive(i)}
          >
            {k.label}
          </button>
        ))}
      </div>
      <TaxonomyList key={kind.kind} kind={kind} />
    </>
  );
}
