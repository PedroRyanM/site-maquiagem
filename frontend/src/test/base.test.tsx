import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';

import { cartCount, cartReducer, cartTotal, type CartItem } from '../contexts/cart';
import { useAsync } from '../hooks/useAsync';
import { useForm } from '../hooks/useForm';
import { ApiError } from '../services/http';
import { formatMoney, formatPhone, maskPhone } from '../utils/format';
import { readableOn, shadeFor } from '../utils/swatch';

const batom = {
  productId: 'p1',
  slug: 'batom',
  name: 'Batom',
  brand: 'X',
  price: 14.5,
  imageUrl: null,
};

describe('carrinho', () => {
  it('soma quantidade ao adicionar o mesmo produto', () => {
    let state: CartItem[] = [];
    state = cartReducer(state, { type: 'add', item: batom, quantity: 1 });
    state = cartReducer(state, { type: 'add', item: batom, quantity: 2 });
    expect(state).toHaveLength(1);
    expect(cartCount(state)).toBe(3);
  });

  it('calcula o total em centavos sem erro de arredondamento', () => {
    const state = cartReducer([], { type: 'add', item: { ...batom, price: 0.1 }, quantity: 3 });
    expect(cartTotal(state)).toBe(0.3);
  });

  it('quantidade zero remove o item e o limite é 99', () => {
    let state = cartReducer([], { type: 'add', item: batom, quantity: 150 });
    expect(state[0]?.quantity).toBe(99);
    state = cartReducer(state, { type: 'set', productId: 'p1', quantity: 0 });
    expect(state).toEqual([]);
  });
});

describe('formatação', () => {
  it('formata dinheiro e telefone', () => {
    expect(formatMoney(14.5)).toMatch(/R\$\s?14,50/);
    expect(formatPhone('62999990000')).toBe('(62) 99999-0000');
    expect(maskPhone('6299')).toBe('(62) 99');
  });

  it('a amostra de cor é sempre a mesma para o mesmo nome e tem texto legível', () => {
    expect(shadeFor('Batom Matte')).toEqual(shadeFor('Batom Matte'));
    expect(readableOn('#FFFFFF')).toBe('#2A1630');
    expect(readableOn('#2A1630')).toBe('#FFFFFF');
  });
});

describe('useForm (hook próprio)', () => {
  const schema = z.object({
    name: z.string().min(2, 'Mínimo de 2 caracteres.'),
    phone: z.string().regex(/^\d{10,11}$/, 'Telefone inválido.'),
  });

  it('mostra erros por campo e não envia', async () => {
    const onValid = vi.fn();
    const { result } = renderHook(() => useForm(schema, { name: 'A', phone: '1' }));
    await act(() => result.current.handleSubmit(onValid)());
    expect(onValid).not.toHaveBeenCalled();
    expect(result.current.errors).toEqual({
      name: 'Mínimo de 2 caracteres.',
      phone: 'Telefone inválido.',
    });

    act(() => result.current.setField('name', 'Ana'));
    expect(result.current.errors.name).toBeUndefined();
  });

  it('coloca no campo certo o erro devolvido pela API', async () => {
    const { result } = renderHook(() => useForm(schema, { name: 'Ana', phone: '62999990000' }));
    await act(() =>
      result.current.handleSubmit(() => {
        throw new ApiError(409, 'CONFLICT', 'Telefone já cadastrado.', [
          { field: 'phone', message: 'Já existe.' },
        ]);
      })(),
    );
    expect(result.current.errors.phone).toBe('Já existe.');
    expect(result.current.errors.form).toBe('Telefone já cadastrado.');
  });
});

describe('useAsync (hook próprio)', () => {
  it('carrega, entrega os dados e busca de novo com reload', async () => {
    const fetcher = vi.fn().mockResolvedValueOnce('primeiro').mockResolvedValueOnce('segundo');
    const { result } = renderHook(() => useAsync(fetcher, []));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.data).toBe('primeiro'));
    act(() => result.current.reload());
    await waitFor(() => expect(result.current.data).toBe('segundo'));
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('expõe o erro', async () => {
    const { result } = renderHook(() => useAsync(() => Promise.reject(new Error('falhou')), []));
    await waitFor(() => expect(result.current.error?.message).toBe('falhou'));
    expect(result.current.loading).toBe(false);
  });
});
