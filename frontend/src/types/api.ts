/** Tipos espelhados das respostas da API (back-end). */

export type Role = 'ADMIN' | 'OPERADOR';
export type OrderStatus = 'PENDENTE' | 'CONFIRMADO' | 'ENTREGUE' | 'CANCELADO';
export type SalesChannel = 'SITE' | 'WHATSAPP' | 'INSTAGRAM' | 'PRESENCIAL';
export type PaymentMethod = 'PIX' | 'CARTAO' | 'DINHEIRO';
export type MovementType = 'ENTRADA' | 'SAIDA' | 'AJUSTE';

export interface Paginated<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface Taxonomy {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

export type TaxonomyRef = Pick<Taxonomy, 'id' | 'name' | 'slug'>;

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string | null;
  costPrice?: number;
  markupPercent?: number;
  salePrice: number;
  stock: number;
  minStock: number;
  active: boolean;
  lowStock: boolean;
  available: boolean;
  category: TaxonomyRef;
  brand: TaxonomyRef;
  tags: TaxonomyRef[];
  createdAt: string;
  updatedAt: string;
}

export interface PriceSuggestion {
  cost: number;
  suggestedPrice: number;
  strategy: string;
  description: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  consentAt: string;
  anonymizedAt: string | null;
  createdAt: string;
  orderCount: number;
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  unitCost?: number;
  subtotal: number;
}

export interface Order {
  id: string;
  code: string;
  channel: SalesChannel;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  total: number;
  notes: string;
  createdAt: string;
  confirmedAt: string | null;
  customer: { id: string; name: string; phone: string };
  createdBy: { id: string; name: string } | null;
  items: OrderItem[];
  nextStatuses: OrderStatus[];
}

export interface OrderReceipt {
  code: string;
  status: OrderStatus;
  total: number;
  createdAt: string;
  items: { productName: string; quantity: number; unitPrice: number; subtotal: number }[];
}

export interface StockMovement {
  id: string;
  type: MovementType;
  quantity: number;
  balanceAfter: number;
  reason: string;
  createdAt: string;
  product: { id: string; name: string };
  user: { id: string; name: string } | null;
  orderCode: string | null;
}

export interface Dashboard {
  period: { from: string; to: string };
  sales: {
    orderCount: number;
    revenue: number;
    itemsSold: number;
    averageTicket: number;
    estimatedProfit?: number;
    profitMarginPercent?: number;
  };
  byChannel: { channel: SalesChannel; orderCount: number; revenue: number }[];
  topProducts: { productId: string; name: string; quantity: number; revenue: number }[];
  ordersByStatus: { status: OrderStatus; count: number }[];
  daily: { date: string; orderCount: number; revenue: number }[];
  pendingOrders: number;
  lowStockProducts: number;
}

export interface FieldError {
  field: string;
  message: string;
}
