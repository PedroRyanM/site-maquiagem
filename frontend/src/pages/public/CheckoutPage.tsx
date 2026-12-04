import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { z } from 'zod';

import { Field } from '../../components/Field';
import { useCart } from '../../contexts/CartContext';
import { useForm } from '../../hooks/useForm';
import { api } from '../../services/api';
import type { PaymentMethod } from '../../types/api';
import { PAYMENT_LABEL, formatMoney, maskPhone } from '../../utils/format';

const schema = z.object({
  name: z.string().trim().min(2, 'Informe seu nome.').max(120),
  phone: z
    .string()
    .transform((v) => v.replace(/\D/g, ''))
    .pipe(z.string().regex(/^\d{10,11}$/, 'Informe o telefone com DDD.')),
  email: z.union([z.literal(''), z.string().trim().pipe(z.email('E-mail inválido.'))]),
  paymentMethod: z.enum(['PIX', 'CARTAO', 'DINHEIRO'], { error: 'Escolha como vai pagar.' }),
  notes: z.string().max(500, 'Máximo de 500 caracteres.'),
  privacyConsent: z.literal(true, {
    error: 'Para enviar o pedido, aceite o aviso de privacidade.',
  }),
});

export function CheckoutPage() {
  const { items, total, dispatch } = useCart();
  const [placedCode, setPlacedCode] = useState<string | null>(null);
  const form = useForm(schema, {
    name: '',
    phone: '',
    email: '',
    paymentMethod: 'PIX' as PaymentMethod,
    notes: '',
    privacyConsent: false as unknown as true,
  });

  // Depois de enviar, vai para o recibo (a sacola já foi esvaziada).
  if (placedCode) return <Navigate to={`/pedido/${placedCode}`} replace />;
  if (items.length === 0) return <Navigate to="/sacola" replace />;

  const submit = form.handleSubmit(async (data) => {
    const receipt = await api.storefront.placeOrder({
      customer: { name: data.name, phone: data.phone, email: data.email || undefined },
      items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      paymentMethod: data.paymentMethod,
      notes: data.notes,
      privacyConsent: true,
    });
    setPlacedCode(receipt.code);
    dispatch({ type: 'clear' });
  });

  return (
    <section className="checkout" aria-labelledby="checkout-title">
      <form onSubmit={submit} noValidate className="checkout__form">
        <h1 id="checkout-title">Enviar pedido</h1>
        <p className="muted">Usamos seus dados só para combinar a entrega deste pedido.</p>

        {form.errors.form ? (
          <p className="form-error" role="alert">
            {form.errors.form}
            {form.errors.form.includes('unidade') ? (
              <>
                {' '}
                <Link to="/sacola">Ajustar a sacola</Link>
              </>
            ) : null}
          </p>
        ) : null}

        <Field label="Nome" error={form.errors.name}>
          {(p) => (
            <input
              {...p}
              autoComplete="name"
              value={form.values.name}
              onChange={(e) => form.setField('name', e.target.value)}
            />
          )}
        </Field>
        <Field
          label="WhatsApp"
          error={form.errors.phone}
          hint="Com DDD. É por ele que confirmamos o pedido."
        >
          {(p) => (
            <input
              {...p}
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="(62) 99999-0000"
              value={form.values.phone}
              onChange={(e) => form.setField('phone', maskPhone(e.target.value))}
            />
          )}
        </Field>
        <Field label="E-mail (opcional)" error={form.errors.email}>
          {(p) => (
            <input
              {...p}
              type="email"
              autoComplete="email"
              value={form.values.email}
              onChange={(e) => form.setField('email', e.target.value)}
            />
          )}
        </Field>

        <fieldset className="choice">
          <legend>Forma de pagamento</legend>
          {(Object.keys(PAYMENT_LABEL) as PaymentMethod[]).map((method) => (
            <label key={method} className="choice__option">
              <input
                type="radio"
                name="paymentMethod"
                value={method}
                checked={form.values.paymentMethod === method}
                onChange={() => form.setField('paymentMethod', method)}
              />
              {PAYMENT_LABEL[method]}
            </label>
          ))}
          {form.errors.paymentMethod ? (
            <p className="field__error">{form.errors.paymentMethod}</p>
          ) : null}
        </fieldset>

        <Field
          label="Observações (opcional)"
          error={form.errors.notes}
          hint="Ex.: melhor horário para entrega."
        >
          {(p) => (
            <textarea
              {...p}
              maxLength={500}
              value={form.values.notes}
              onChange={(e) => form.setField('notes', e.target.value)}
            />
          )}
        </Field>

        <div className="privacy-notice">
          <p>
            <strong>Aviso de privacidade.</strong> Guardamos seu nome, telefone e, se informar, seu
            e-mail, apenas para confirmar e entregar este pedido. Não compartilhamos com terceiros.
            Você pode pedir a exclusão a qualquer momento.{' '}
            <Link to="/privacidade" target="_blank">
              Ler o aviso completo
            </Link>
          </p>
          <label className="check">
            <input
              type="checkbox"
              checked={form.values.privacyConsent === true}
              onChange={(e) => form.setField('privacyConsent', e.target.checked as true)}
              aria-invalid={Boolean(form.errors.privacyConsent)}
            />
            <span>Li e concordo com o uso dos meus dados para este pedido.</span>
          </label>
          {form.errors.privacyConsent ? (
            <p className="field__error">{form.errors.privacyConsent}</p>
          ) : null}
        </div>

        <button type="submit" className="btn btn--primary" disabled={form.submitting}>
          {form.submitting ? 'Enviando…' : 'Enviar pedido'}
        </button>
      </form>

      <aside className="checkout__summary" aria-label="Resumo">
        <h2>Resumo</h2>
        <ul>
          {items.map((i) => (
            <li key={i.productId}>
              <span>
                {i.quantity}× {i.name}
              </span>
              <span>{formatMoney(i.price * i.quantity)}</span>
            </li>
          ))}
        </ul>
        <p className="checkout__total">
          Total <strong>{formatMoney(total)}</strong>
        </p>
      </aside>
    </section>
  );
}
