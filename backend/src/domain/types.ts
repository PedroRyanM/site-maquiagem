/**
 * Tipos do domínio. Espelham os enums do schema Prisma, mas ficam aqui para que as
 * regras de negócio não dependam do ORM (os enums do Prisma são compatíveis com eles).
 */
export const ROLES = ['ADMIN', 'OPERADOR'] as const;
export type Role = (typeof ROLES)[number];

export const ORDER_STATUSES = ['PENDENTE', 'CONFIRMADO', 'ENTREGUE', 'CANCELADO'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const SALES_CHANNELS = ['SITE', 'WHATSAPP', 'INSTAGRAM', 'PRESENCIAL'] as const;
export type SalesChannel = (typeof SALES_CHANNELS)[number];

export const PAYMENT_METHODS = ['PIX', 'CARTAO', 'DINHEIRO'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const MOVEMENT_TYPES = ['ENTRADA', 'SAIDA', 'AJUSTE'] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];
