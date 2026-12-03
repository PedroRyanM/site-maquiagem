import bcrypt from 'bcryptjs';

import type { IPasswordHasher } from '../interfaces/security.js';

export class BcryptPasswordHasher implements IPasswordHasher {
  constructor(private readonly rounds = 10) {}

  public hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.rounds);
  }

  public compare(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
