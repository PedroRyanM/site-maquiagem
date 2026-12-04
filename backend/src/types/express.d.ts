import type { AuthUser } from '../models/User.js';

// Acrescenta `req.user` ao tipo Request do Express (preenchido pelo middleware authenticate).
declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

export {};
