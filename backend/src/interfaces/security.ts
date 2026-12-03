import type { AuthUser } from '../models/User.js';

/** Abstração do algoritmo de hash: o serviço não sabe que é bcrypt. */
export interface IPasswordHasher {
  hash(plain: string): Promise<string>;
  compare(plain: string, hash: string): Promise<boolean>;
}

/** Abstração do token de acesso: o serviço não sabe que é JWT. */
export interface ITokenService {
  sign(user: AuthUser): string;
  verify(token: string): AuthUser;
}
