import { z } from 'zod';

import { Field } from '../../components/Field';
import { LoadState } from '../../components/LoadState';
import { PageHeader } from '../../components/PageHeader';
import { Pagination } from '../../components/Pagination';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useForm } from '../../hooks/useForm';
import { usePaginatedList } from '../../hooks/usePaginatedList';
import { api } from '../../services/api';
import type { MovementType, StockMovement } from '../../types/api';
import { MOVEMENT_LABEL, formatDateTime } from '../../utils/format';

const schema = z
  .object({
    productId: z.string().min(1, 'Escolha o produto.'),
    type: z.enum(['ENTRADA', 'SAIDA', 'AJUSTE']),
    quantity: z.string().regex(/^\d+$/, 'Use um número inteiro.'),
    reason: z.string().max(200),
  })
  .refine((d) => d.type === 'AJUSTE' || Number(d.quantity) > 0, {
    path: ['quantity'],
    message: 'A quantidade deve ser maior que zero.',
  })
  .refine((d) => d.type !== 'AJUSTE' || d.reason.trim().length >= 3, {
    path: ['reason'],
    message: 'Explique o motivo do ajuste.',
  });

const HINT: Record<MovementType, string> = {
  ENTRADA: 'Quantas unidades chegaram.',
  SAIDA:
    'Quantas unidades saíram (perda, brinde, uso próprio). Vendas dão baixa sozinhas ao confirmar o pedido.',
  AJUSTE: 'O saldo contado na prateleira. Ele substitui o saldo atual.',
};

type MovementFilters = { type?: MovementType; productId?: string };

export function InventoryPage() {
  const { notify } = useToast();
  const products = useAsync(() => api.products.list({ pageSize: 100, sort: 'name' }), []);
  const history = usePaginatedList<StockMovement, MovementFilters>((q, s) =>
    api.inventory.history(q, s),
  );
  const form = useForm(schema, {
    productId: '',
    type: 'ENTRADA' as MovementType,
    quantity: '',
    reason: '',
  });
  const v = form.values;
  const selected = products.data?.items.find((p) => p.id === v.productId);

  const submit = form.handleSubmit(async (data) => {
    const movement = await api.inventory.move({
      ...data,
      quantity: Number(data.quantity),
      reason: data.reason || undefined,
    });
    notify(
      `${MOVEMENT_LABEL[movement.type]} registrada. ${movement.product.name} agora tem ${movement.balanceAfter} un.`,
    );
    form.reset({ ...data, quantity: '', reason: '' });
    history.reload();
    products.reload();
  });

  return (
    <>
      <PageHeader title="Estoque" />
      <div className="split">
        <form className="form-panel" onSubmit={submit} noValidate aria-labelledby="move-title">
          <h2 id="move-title">Registrar movimentação</h2>
          {form.errors.form ? (
            <p className="form-error" role="alert">
              {form.errors.form}
            </p>
          ) : null}
          <Field
            label="Produto"
            error={form.errors.productId}
            hint={selected ? `Saldo atual: ${selected.stock} un.` : undefined}
          >
            {(p) => (
              <select
                {...p}
                value={v.productId}
                onChange={(e) => form.setField('productId', e.target.value)}
              >
                <option value="">Escolha</option>
                {products.data?.items.map((prod) => (
                  <option key={prod.id} value={prod.id}>
                    {prod.name} ({prod.stock} un.)
                  </option>
                ))}
              </select>
            )}
          </Field>
          <fieldset className="choice">
            <legend>Tipo</legend>
            {(Object.keys(MOVEMENT_LABEL) as MovementType[]).map((t) => (
              <label key={t} className="choice__option">
                <input
                  type="radio"
                  name="type"
                  checked={v.type === t}
                  onChange={() => form.setField('type', t)}
                />
                {MOVEMENT_LABEL[t]}
              </label>
            ))}
          </fieldset>
          <Field
            label={v.type === 'AJUSTE' ? 'Saldo contado' : 'Quantidade'}
            error={form.errors.quantity}
            hint={HINT[v.type]}
          >
            {(p) => (
              <input
                {...p}
                inputMode="numeric"
                value={v.quantity}
                onChange={(e) => form.setField('quantity', e.target.value)}
              />
            )}
          </Field>
          <Field
            label={v.type === 'AJUSTE' ? 'Motivo' : 'Motivo (opcional)'}
            error={form.errors.reason}
          >
            {(p) => (
              <input
                {...p}
                value={v.reason}
                onChange={(e) => form.setField('reason', e.target.value)}
              />
            )}
          </Field>
          <button type="submit" className="btn btn--primary" disabled={form.submitting}>
            Registrar {MOVEMENT_LABEL[v.type].toLowerCase()}
          </button>
        </form>

        <section aria-labelledby="hist-title">
          <div className="section-head">
            <h2 id="hist-title">Histórico</h2>
            <select
              aria-label="Tipo de movimentação"
              value={history.filters.type ?? ''}
              onChange={(e) =>
                history.setFilter('type', (e.target.value || undefined) as MovementType | undefined)
              }
            >
              <option value="">Todos os tipos</option>
              {(Object.keys(MOVEMENT_LABEL) as MovementType[]).map((t) => (
                <option key={t} value={t}>
                  {MOVEMENT_LABEL[t]}
                </option>
              ))}
            </select>
          </div>
          <LoadState
            loading={history.loading}
            error={history.error}
            empty={history.data ? history.data.total === 0 : undefined}
            onRetry={history.reload}
            emptyMessage={<p>Nenhuma movimentação ainda.</p>}
          >
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th scope="col">Data</th>
                    <th scope="col">Produto</th>
                    <th scope="col">Tipo</th>
                    <th scope="col" className="num">
                      Qtd.
                    </th>
                    <th scope="col" className="num">
                      Saldo
                    </th>
                    <th scope="col">Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  {history.data?.items.map((m) => (
                    <tr key={m.id}>
                      <td>{formatDateTime(m.createdAt)}</td>
                      <td>{m.product.name}</td>
                      <td>{MOVEMENT_LABEL[m.type]}</td>
                      <td className="num">
                        {m.type === 'SAIDA'
                          ? `−${m.quantity}`
                          : m.type === 'ENTRADA'
                            ? `+${m.quantity}`
                            : m.quantity}
                      </td>
                      <td className="num">{m.balanceAfter}</td>
                      <td>
                        {m.reason}
                        {m.user ? <span className="muted"> por {m.user.name}</span> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </LoadState>
          {history.data ? (
            <Pagination
              page={history.data.page}
              totalPages={history.data.totalPages}
              total={history.data.total}
              onChange={history.setPage}
              noun={['movimentação', 'movimentações']}
            />
          ) : null}
        </section>
      </div>
    </>
  );
}
