import type { Request, Response } from 'express';

import { currentUser } from '../middlewares/auth.js';
import type { AuthService } from '../services/AuthService.js';
import { loginSchema } from '../validators/userValidators.js';
import { validate } from '../validators/validate.js';

/** Controllers só traduzem HTTP ↔ serviço: validam a entrada e devolvem o status. */
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  public login = async (req: Request, res: Response): Promise<void> => {
    const result = await this.auth.login(validate(loginSchema, req.body));
    res.json(result);
  };

  public me = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.auth.me(currentUser(req)));
  };
}
