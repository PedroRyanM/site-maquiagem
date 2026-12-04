import type {
  Customer,
  Dashboard,
  MovementType,
  Order,
  OrderReceipt,
  OrderStatus,
  Paginated,
  PaymentMethod,
  PriceSuggestion,
  Product,
  Role,
  SalesChannel,
  StockMovement,
  Taxonomy,
  User,
} from '../types/api';
import { http } from './http';

export interface ListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  [key: string]: string | number | boolean | undefined;
}

export interface CustomerInput {
  name: string;
  phone: string;
  email?: string;
}

export interface OrderInput {
  customer: CustomerInput;
  items: { productId: string; quantity: number }[];
  paymentMethod: PaymentMethod;
  notes?: string;
}

export interface ProductInput {
  name: string;
  description: string;
  imageUrl: string;
  costPrice: number;
  salePrice?: number;
  minStock: number;
  active: boolean;
  categoryId: string;
  brandId: string;
  tagIds: string[];
}

export type TaxonomyKind = 'categories' | 'brands' | 'tags';

/** Cada função conhece a rota e o tipo da resposta: as telas não montam URLs. */
export const api = {
  auth: {
    login: (email: string, password: string) =>
      http.post<{ token: string; user: User }>('/auth/login', { email, password }),
    me: () => http.get<User>('/auth/me'),
  },

  storefront: {
    products: (params: ListParams, signal?: AbortSignal) =>
      http.get<Paginated<Product>>('/public/products', params, signal),
    product: (slug: string) => http.get<Product>(`/public/products/${encodeURIComponent(slug)}`),
    categories: () => http.get<Taxonomy[]>('/public/categories'),
    brands: () => http.get<Taxonomy[]>('/public/brands'),
    tags: () => http.get<Taxonomy[]>('/public/tags'),
    placeOrder: (input: OrderInput & { privacyConsent: true }) =>
      http.post<OrderReceipt>('/public/orders', input),
    receipt: (code: string) => http.get<OrderReceipt>(`/public/orders/${encodeURIComponent(code)}`),
  },

  products: {
    list: (params: ListParams, signal?: AbortSignal) =>
      http.get<Paginated<Product>>('/products', params, signal),
    get: (id: string) => http.get<Product>(`/products/${id}`),
    create: (input: ProductInput) => http.post<Product>('/products', input),
    update: (id: string, input: Partial<ProductInput>) =>
      http.patch<Product>(`/products/${id}`, input),
    remove: (id: string) =>
      http.delete<{ deleted: boolean; deactivated: boolean }>(`/products/${id}`),
    suggestPrice: (cost: number) =>
      http.get<PriceSuggestion>('/products/price-suggestion', { cost }),
  },

  taxonomies: {
    list: (kind: TaxonomyKind, params: ListParams, signal?: AbortSignal) =>
      http.get<Paginated<Taxonomy>>(`/${kind}`, params, signal),
    all: (kind: TaxonomyKind) => http.get<Taxonomy[]>(`/${kind}/all`),
    create: (kind: TaxonomyKind, name: string) => http.post<Taxonomy>(`/${kind}`, { name }),
    update: (kind: TaxonomyKind, id: string, name: string) =>
      http.put<Taxonomy>(`/${kind}/${id}`, { name }),
    remove: (kind: TaxonomyKind, id: string) => http.delete<void>(`/${kind}/${id}`),
  },

  inventory: {
    history: (params: ListParams, signal?: AbortSignal) =>
      http.get<Paginated<StockMovement>>('/inventory/movements', params, signal),
    move: (input: { productId: string; type: MovementType; quantity: number; reason?: string }) =>
      http.post<StockMovement>('/inventory/movements', input),
  },

  customers: {
    list: (params: ListParams, signal?: AbortSignal) =>
      http.get<Paginated<Customer>>('/customers', params, signal),
    create: (input: CustomerInput & { consent: true }) => http.post<Customer>('/customers', input),
    update: (id: string, input: Partial<CustomerInput>) =>
      http.patch<Customer>(`/customers/${id}`, input),
    anonymize: (id: string) => http.post<Customer>(`/customers/${id}/anonymize`),
    remove: (id: string) => http.delete<void>(`/customers/${id}`),
  },

  orders: {
    list: (params: ListParams, signal?: AbortSignal) =>
      http.get<Paginated<Order>>('/orders', params, signal),
    get: (id: string) => http.get<Order>(`/orders/${id}`),
    create: (input: OrderInput & { channel: SalesChannel }) => http.post<Order>('/orders', input),
    changeStatus: (id: string, status: OrderStatus) =>
      http.patch<Order>(`/orders/${id}/status`, { status }),
  },

  reports: {
    dashboard: (from?: string, to?: string) =>
      http.get<Dashboard>('/reports/dashboard', { from, to }),
  },

  users: {
    list: (params: ListParams, signal?: AbortSignal) =>
      http.get<Paginated<User>>('/users', params, signal),
    create: (input: { name: string; email: string; password: string; role: Role }) =>
      http.post<User>('/users', input),
    update: (
      id: string,
      input: Partial<{
        name: string;
        email: string;
        password: string;
        role: Role;
        active: boolean;
      }>,
    ) => http.patch<User>(`/users/${id}`, input),
    deactivate: (id: string) => http.delete<User>(`/users/${id}`),
  },
};
