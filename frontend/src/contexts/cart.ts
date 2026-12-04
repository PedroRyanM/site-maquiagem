/** Regras do carrinho como funções puras (fáceis de testar). */

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
}

export const MAX_PER_ITEM = 99;

export type CartAction =
  | { type: 'add'; item: Omit<CartItem, 'quantity'>; quantity: number }
  | { type: 'set'; productId: string; quantity: number }
  | { type: 'remove'; productId: string }
  | { type: 'clear' };

export function cartReducer(state: CartItem[], action: CartAction): CartItem[] {
  switch (action.type) {
    case 'add': {
      const existing = state.find((i) => i.productId === action.item.productId);
      if (existing) {
        return state.map((i) =>
          i.productId === action.item.productId
            ? { ...i, quantity: Math.min(MAX_PER_ITEM, i.quantity + action.quantity) }
            : i,
        );
      }
      return [...state, { ...action.item, quantity: Math.min(MAX_PER_ITEM, action.quantity) }];
    }
    case 'set':
      if (action.quantity <= 0) return state.filter((i) => i.productId !== action.productId);
      return state.map((i) =>
        i.productId === action.productId
          ? { ...i, quantity: Math.min(MAX_PER_ITEM, Math.floor(action.quantity)) }
          : i,
      );
    case 'remove':
      return state.filter((i) => i.productId !== action.productId);
    case 'clear':
      return [];
  }
}

/** Total em reais, somando em centavos para não errar arredondamento. */
export function cartTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + Math.round(i.price * 100) * i.quantity, 0) / 100;
}

export function cartCount(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity, 0);
}
