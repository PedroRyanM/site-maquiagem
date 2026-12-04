import { type ReactNode, createContext, useContext, useEffect, useMemo, useReducer } from 'react';

import { type CartAction, type CartItem, cartCount, cartReducer, cartTotal } from './cart';

const STORAGE_KEY = 'loja.cart';

interface CartContextValue {
  items: CartItem[];
  count: number;
  total: number;
  dispatch: (action: CartAction) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, dispatch] = useReducer(cartReducer, [], loadCart);

  // O carrinho sobrevive a um recarregamento da página (fica só neste navegador).
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* sem storage: o carrinho vale até fechar a aba */
    }
  }, [items]);

  const value = useMemo(
    () => ({ items, count: cartCount(items), total: cartTotal(items), dispatch }),
    [items],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart precisa estar dentro de <CartProvider>');
  return ctx;
}
