import jwt, { type SignOptions } from 'jsonwebtoken';
import { z } from 'zod';

import { ROLES } from '../domain/types.js';
import { UnauthorizedError } from '../exceptions/index.js';
import type { ITokenService } from '../interfaces/security.js';
import type { AuthUser } from '../models/User.js';

const payloadSchema = z.object({
  sub: z.string(),
  name: z.string(),
  role: z.enum(ROLES),
});

export class JwtTokenService implements ITokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  public sign(user: AuthUser): string {
    return jwt.sign({ name: user.name, role: user.role }, this.secret, {
      subject: user.id,
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
    });
  }

  public verify(token: string): AuthUser {
    try {
      const decoded = payloadSchema.parse(jwt.verify(token, this.secret));
      return { id: decoded.sub, name: decoded.name, role: decoded.role };
    } catch {
      throw new UnauthorizedError('Sessão inválida ou expirada. Entre novamente.');
    }
  }
}
