import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';

import { Field } from '../../components/Field';
import { LoadState } from '../../components/LoadState';
import { PageHeader } from '../../components/PageHeader';
import { Swatch } from '../../components/Swatch';
import { useToast } from '../../contexts/ToastContext';
import { useAsync } from '../../hooks/useAsync';
import { useDebounce } from '../../hooks/useDebounce';
import { useForm } from '../../hooks/useForm';
import { api, type ProductInput } from '../../services/api';
import type { PriceSuggestion, Product } from '../../types/api';
import { formatMoney } from '../../utils/format';

const money = (msg: string) =>
  z
    .string()
    .trim()
    .min(1, msg)
    .transform((v) => Number(v.replace(',', '.')))
    .pipe(z.number({ error: 'Valor inválido.' }).min(0, 'Não pode ser negativo.'));

const schema = z
  .object({
    name: z.string().trim().min(2, 'Mínimo de 2 caracteres.').max(120),
    description: z.string().max(2000),
    imageUrl: z.union([
      z.literal(''),
      z
        .string()
        .regex(/^\/produtos\/[a-z0-9-]+\.(webp|jpe?g|png)$/, 'Use /produtos/nome-da-foto.webp'),
      z.url({
        protocol: /^https$/,
        error: 'Use /produtos/nome-da-foto.webp ou um endereço https://',
      }),
    ]),
    costPrice: money('Informe o custo.'),
    salePrice: z.string(),
    minStock: z.string().regex(/^\d+$/, 'Use um número inteiro.'),
    active: z.boolean(),
    categoryId: z.string().min(1, 'Escolha a categoria.'),
    brandId: z.string().min(1, 'Escolha a marca.'),
    tagIds: z.array(z.string()),
  })
  .refine((d) => d.salePrice === '' || Number(d.salePrice.replace(',', '.')) >= d.costPrice, {
    path: ['salePrice'],
    message: 'O preço de venda não pode ser menor que o custo.',
  });

type Values = z.input<typeof schema>;

const empty: Values = {
  name: '',
  description: '',
  imageUrl: '',
  costPrice: '',
  salePrice: '',
  minStock: '0',
  active: true,
  categoryId: '',
  brandId: '',
  tagIds: [],
};

const toValues = (p: Product): Values => ({
  name: p.name,
  description: p.description,
  imageUrl: p.imageUrl ?? '',
  costPrice: String(p.costPrice ?? ''),
  salePrice: String(p.salePrice),
  minStock: String(p.minStock),
  active: p.active,
  categoryId: p.category.id,
  brandId: p.brand.id,
  tagIds: p.tags.map((t) => t.id),
});

export function ProductFormPage() {
  const { id } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const { notify } = useToast();
  const options = useAsync(
    () =>
      Promise.all([
        api.taxonomies.all('categories'),
        api.taxonomies.all('brands'),
        api.taxonomies.all('tags'),
      ]),
    [],
  );
  const current = useAsync(() => (id ? api.products.get(id) : Promise.resolve(null)), [id]);
  const form = useForm(schema, empty);
  const [suggestion, setSuggestion] = useState<PriceSuggestion | null>(null);
  const cost = useDebounce(form.values.costPrice, 400);

  const { reset } = form;
  useEffect(() => {
    if (current.data) reset(toValues(current.data));
  }, [current.data, reset]);

  // Preço sugerido (RN07) calculado pela API enquanto o custo é digitado.
  useEffect(() => {
    const value = Number(cost.replace(',', '.'));
    if (!cost || !Number.isFinite(value) || value < 0) return;
    let alive = true;
    api.products
      .suggestPrice(value)
      .then((s) => alive && setSuggestion(s))
      .catch(() => alive && setSuggestion(null));
    return () => {
      alive = false;
    };
  }, [cost]);

  const submit = form.handleSubmit(async (data) => {
    const input: ProductInput = {
      ...data,
      minStock: Number(data.minStock),
      salePrice: data.salePrice === '' ? undefined : Number(data.salePrice.replace(',', '.')),
    };
    if (id) {
      await api.products.update(id, input);
      notify('Produto salvo.');
    } else {
      await api.products.create(input);
      notify('Produto cadastrado.');
    }
    navigate('/painel/produtos');
  });

  const [categories, brands, tags] = options.data ?? [[], [], []];
  const v = form.values;

  return (
    <>
      <Link to="/painel/produtos" className="back-link">
        Voltar para produtos
      </Link>
      <PageHeader title={editing ? 'Editar produto' : 'Cadastrar produto'} />
      <LoadState
        loading={options.loading || (editing && current.loading)}
        error={options.error ?? current.error}
      >
        <form className="form-panel form-panel--product" onSubmit={submit} noValidate>
          <div className="form-panel__preview" aria-hidden="true">
            <Swatch name={v.name || 'Produto'} imageUrl={v.imageUrl || null} size="md" />
          </div>
          <div>
            {form.errors.form ? (
              <p className="form-error" role="alert">
                {form.errors.form}
              </p>
            ) : null}
            <Field label="Nome" error={form.errors.name}>
              {(p) => (
                <input
                  {...p}
                  value={v.name}
                  onChange={(e) => form.setField('name', e.target.value)}
                />
              )}
            </Field>
            <div className="form-grid">
              <Field label="Categoria" error={form.errors.categoryId}>
                {(p) => (
                  <select
                    {...p}
                    value={v.categoryId}
                    onChange={(e) => form.setField('categoryId', e.target.value)}
                  >
                    <option value="">Escolha</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
              <Field label="Marca" error={form.errors.brandId}>
                {(p) => (
                  <select
                    {...p}
                    value={v.brandId}
                    onChange={(e) => form.setField('brandId', e.target.value)}
                  >
                    <option value="">Escolha</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                )}
              </Field>
            </div>
            <div className="form-grid">
              <Field label="Custo (R$)" error={form.errors.costPrice}>
                {(p) => (
                  <input
                    {...p}
                    inputMode="decimal"
                    value={v.costPrice}
                    onChange={(e) => form.setField('costPrice', e.target.value)}
                  />
                )}
              </Field>
              <Field
                label="Preço de venda (R$)"
                error={form.errors.salePrice}
                hint={
                  suggestion
                    ? `Sugerido: ${formatMoney(suggestion.suggestedPrice)} (${suggestion.description}). Deixe em branco para usar.`
                    : 'Deixe em branco para usar o preço sugerido.'
                }
              >
                {(p) => (
                  <input
                    {...p}
                    inputMode="decimal"
                    value={v.salePrice}
                    placeholder={suggestion ? String(suggestion.suggestedPrice) : ''}
                    onChange={(e) => form.setField('salePrice', e.target.value)}
                  />
                )}
              </Field>
              <Field
                label="Estoque mínimo"
                error={form.errors.minStock}
                hint="Abaixo disso o produto aparece como estoque baixo."
              >
                {(p) => (
                  <input
                    {...p}
                    inputMode="numeric"
                    value={v.minStock}
                    onChange={(e) => form.setField('minStock', e.target.value)}
                  />
                )}
              </Field>
            </div>
            <Field label="Descrição" error={form.errors.description}>
              {(p) => (
                <textarea
                  {...p}
                  value={v.description}
                  onChange={(e) => form.setField('description', e.target.value)}
                />
              )}
            </Field>
            <Field label="Foto (endereço da imagem, opcional)" error={form.errors.imageUrl}>
              {(p) => (
                <input
                  {...p}
                  type="url"
                  value={v.imageUrl}
                  onChange={(e) => form.setField('imageUrl', e.target.value)}
                />
              )}
            </Field>
            <fieldset className="choice">
              <legend>Características</legend>
              <div className="chips">
                {tags.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    className="chip"
                    aria-pressed={v.tagIds.includes(t.id)}
                    onClick={() =>
                      form.setField(
                        'tagIds',
                        v.tagIds.includes(t.id)
                          ? v.tagIds.filter((x) => x !== t.id)
                          : [...v.tagIds, t.id],
                      )
                    }
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="check">
              <input
                type="checkbox"
                checked={v.active}
                onChange={(e) => form.setField('active', e.target.checked)}
              />
              <span>Mostrar na vitrine</span>
            </label>
            {!editing ? (
              <p className="muted">
                O produto começa com estoque zero. Registre a entrada das unidades na tela de
                Estoque.
              </p>
            ) : null}
            <button type="submit" className="btn btn--primary" disabled={form.submitting}>
              {form.submitting ? 'Salvando…' : editing ? 'Salvar produto' : 'Cadastrar produto'}
            </button>
          </div>
        </form>
      </LoadState>
    </>
  );
}
