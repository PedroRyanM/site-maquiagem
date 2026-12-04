/** Cliente com dados mínimos (LGPD): nome e telefone; e-mail opcional. */
export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  consentAt: Date;
  anonymizedAt: Date | null;
  createdAt: Date;
  orderCount: number;
}

export interface CreateCustomerData {
  name: string;
  phone: string;
  email: string | null;
  consentAt: Date;
}

export interface UpdateCustomerData {
  name?: string;
  phone?: string;
  email?: string | null;
  anonymizedAt?: Date;
}
