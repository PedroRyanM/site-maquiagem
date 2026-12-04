import type { Role } from '../domain/types.js';

/** Usuário como sai da API: nunca carrega o hash da senha. */
export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: Date;
}

/** Uso interno (login): inclui o hash. */
export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface UpdateUserData {
  name?: string;
  email?: string;
  passwordHash?: string;
  role?: Role;
  active?: boolean;
}

export interface UserFilter {
  role?: Role;
  active?: boolean;
}

/** Dados do usuário autenticado que circulam na requisição (vindos do JWT). */
export interface AuthUser {
  id: string;
  name: string;
  role: Role;
}
