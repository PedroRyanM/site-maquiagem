import type { NextFunction, Request, RequestHandler, Response } from 'express';

import type { Role } from '../domain/types.js';
import { ForbiddenError, UnauthorizedError } from '../exceptions/index.js';
import type { ITokenService } from '../interfaces/security.js';
import type { AuthUser } from '../models/User.js';

/** Exige um token válido no cabeçalho `Authorization: Bearer <token>`. */
export function authenticate(tokens: ITokenService): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedError('Faça login para continuar.');
    }
    req.user = tokens.verify(header.slice('Bearer '.length).trim());
    next();
  };
}

/** Exige que o usuário autenticado tenha um dos perfis informados. */
export function authorize(...roles: Role[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new UnauthorizedError();
    if (!roles.includes(req.user.role)) throw new ForbiddenError();
    next();
  };
}

/** Lê o usuário autenticado dentro de um controller (garantido pelo `authenticate`). */
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new UnauthorizedError();
  return req.user;
}
