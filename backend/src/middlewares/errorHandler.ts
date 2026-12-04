import { PrismaClientKnownRequestError } from '@prisma/client/runtime/library';
import type { ErrorRequestHandler, RequestHandler } from 'express';

import { DomainError, NotFoundError } from '../exceptions/index.js';

/** Rota inexistente → 404 no mesmo formato dos outros erros. */
export const notFoundHandler: RequestHandler = (req) => {
  throw new NotFoundError('Rota', `${req.method} ${req.path}`);
};

/**
 * Tratamento CENTRALIZADO de erros. Todo erro lançado em controllers, serviços ou
 * repositórios termina aqui e vira uma resposta `{ error: { code, message, details? } }`.
 */
export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  if (err instanceof DomainError) {
    res.status(err.statusCode).json({ error: err.toJSON() });
    return;
  }

  if (err instanceof PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({ error: { code: 'CONFLICT', message: 'Registro já cadastrado.' } });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Registro não encontrado.' } });
      return;
    }
    if (err.code === 'P2003') {
      res.status(409).json({
        error: { code: 'CONFLICT', message: 'Registro em uso por outros cadastros.' },
      });
      return;
    }
  }

  // JSON malformado no corpo da requisição
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: { code: 'INVALID_JSON', message: 'JSON inválido.' } });
    return;
  }

  console.error(err);
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Erro interno do servidor.' } });
};
