import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';

import { Field } from '../../components/Field';
import { PageHeader } from '../../components/PageHeader';
import { QuantityStepper } from '../../components/QuantityStepper';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useForm } from '../../hooks/useForm';
import { api } from '../../services/api';
import type { PaymentMethod, SalesChannel } from '../../types/api';
import { CHANNEL_LABEL, PAYMENT_LABEL, formatMoney, maskPhone } from '../../utils/format';

const schema = z.object({
  name: z.string().trim().min(2, 'Informe o nome do cliente.'),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .pipe(z.string().regex(/^\d{10,11}$/, 'Telefone com DDD.')),
  channel: z.enum(['WHATSAPP', 'INSTAGRAM', 'PRESENCIAL', 'SITE']),
  paymentMethod: z.enum(['PIX', 'CARTAO', 'DINHEIRO']),
  notes: z.string().max(500),
});

/** HU06: lançar pedido que chegou pelo WhatsApp, Instagram ou presencialmente. */
export function OrderFormPage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const products = useAsync(() => api.products.list({ pageSize: 100, available: true }), []);
  const [lines, setLines] = useState<{ productId: string; quantity: number }[]>([]);
  const [picked, setPicked] = useState('');
  const [itemsError, setItemsError] = useState<string | null>(null);
  const form = useForm(schema, {
    name: '',
    phone: '',
    channel: 'WHATSAPP' as SalesChannel,
    paymentMethod: 'PIX' as PaymentMethod,
    notes: '',
  });

  const catalog = products.data?.items ?? [];
  const find = (id: string) => catalog.find((p) => p.id === id);
  const total =
    lines.reduce(
      (sum, l) => sum + Math.round((find(l.productId)?.salePrice ?? 0) * 100) * l.quantity,
      0,
    ) / 100;

  const addLine = () => {
    if (!picked) return;
    setLines((prev) =>
      prev.some((l) => l.productId === picked)
        ? prev.map((l) => (l.productId === picked ? { ...l, quantity: l.quantity + 1 } : l))
        : [...prev, { productId: picked, quantity: 1 }],
    );
    setPicked('');
    setItemsError(null);
  };

  const submit = form.handleSubmit(async (data) => {
    if (lines.length === 0) {
      setItemsError('Adicione pelo menos um produto.');
      return;
    }
    const order = await api.orders.create({
      customer: { name: data.name, phone: data.phone },
      items: lines,
      channel: data.channel,
      paymentMethod: data.paymentMethod,
      notes: data.notes,
    });
    notify(`Pedido ${order.code} lançado.`);
    navigate(`/painel/pedidos/${order.id}`);
  });

  return (
    <>
      <PageHeader title="Lançar pedido" />
      <form className="form-panel" onSubmit={submit} noValidate>
        {form.errors.form ? (
          <p className="form-error" role="alert">
            {form.errors.form}
          </p>
        ) : null}
        <div className="form-grid">
          <Field label="Nome do cliente" error={form.errors.name}>
            {(p) => (
              <input
                {...p}
                value={form.values.name}
                onChange={(e) => form.setField('name', e.target.value)}
              />
            )}
          </Field>
          <Field label="Telefone" error={form.errors.phone}>
            {(p) => (
              <input
                {...p}
                type="tel"
                value={form.values.phone}
                onChange={(e) => form.setField('phone', maskPhone(e.target.value))}
              />
            )}
          </Field>
          <Field label="Canal" error={form.errors.channel}>
            {(p) => (
              <select
                {...p}
                value={form.values.channel}
                onChange={(e) => form.setField('channel', e.target.value as SalesChannel)}
              >
                {(['WHATSAPP', 'INSTAGRAM', 'PRESENCIAL'] as SalesChannel[]).map((c) => (
                  <option key={c} value={c}>
                    {CHANNEL_LABEL[c]}
                  </option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Pagamento" error={form.errors.paymentMethod}>
            {(p) => (
              <select
                {...p}
                value={form.values.paymentMethod}
                onChange={(e) => form.setField('paymentMethod', e.target.value as PaymentMethod)}
              >
                {(Object.keys(PAYMENT_LABEL) as PaymentMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_LABEL[m]}
                  </option>
                ))}
              </select>
            )}
          </Field>
        </div>

        <fieldset className="items-picker">
          <legend>Produtos</legend>
          <div className="items-picker__add">
            <label className="sr-only" htmlFor="pick">
              Produto
            </label>
            <select id="pick" value={picked} onChange={(e) => setPicked(e.target.value)}>
              <option value="">
                {products.loading ? 'Carregando produtos…' : 'Escolha um produto com estoque'}
              </option>
              {catalog.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({formatMoney(p.salePrice)}, {p.stock} em estoque)
                </option>
              ))}
            </select>
            <button type="button" className="btn btn--ghost" onClick={addLine} disabled={!picked}>
              Adicionar produto
            </button>
          </div>
          {itemsError ? <p className="field__error">{itemsError}</p> : null}
          <ul className="bag__list">
            {lines.map((l) => {
              const p = find(l.productId);
              return (
                <li key={l.productId} className="line">
                  <span>{p?.name}</span>
                  <QuantityStepper
                    value={l.quantity}
                    max={p?.stock ?? 99}
                    label={`Quantidade de ${p?.name ?? ''}`}
                    onChange={(q) =>
                      setLines((prev) =>
                        prev.map((x) => (x.productId === l.productId ? { ...x, quantity: q } : x)),
                      )
                    }
                  />
                  <span className="num">{formatMoney((p?.salePrice ?? 0) * l.quantity)}</span>
                  <button
                    type="button"
                    className="btn btn--icon"
                    aria-label={`Remover ${p?.name ?? ''}`}
                    onClick={() =>
                      setLines((prev) => prev.filter((x) => x.productId !== l.productId))
                    }
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="checkout__total">
            Total <strong>{formatMoney(total)}</strong>
          </p>
        </fieldset>

        <Field label="Observações (opcional)" error={form.errors.notes}>
          {(p) => (
            <textarea
              {...p}
              value={form.values.notes}
              onChange={(e) => form.setField('notes', e.target.value)}
            />
          )}
        </Field>
        <p className="muted">
          O cliente autorizou o uso do nome e do telefone para este pedido (LGPD). O pedido começa
          pendente e o estoque só é baixado na confirmação.
        </p>
        <button type="submit" className="btn btn--primary" disabled={form.submitting}>
          {form.submitting ? 'Lançando…' : 'Lançar pedido'}
        </button>
      </form>
    </>
  );
}
