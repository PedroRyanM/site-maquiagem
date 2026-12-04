import type { Request, Response } from 'express';

import { currentUser } from '../middlewares/auth.js';
import type { UserService } from '../services/UserService.js';
import { idParamSchema } from '../validators/common.js';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
} from '../validators/userValidators.js';
import { validate } from '../validators/validate.js';

export class UserController {
  constructor(private readonly users: UserService) {}

  public list = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.users.list(validate(listUsersQuerySchema, req.query)));
  };

  public get = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(idParamSchema, req.params);
    res.json(await this.users.getById(id));
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.users.create(validate(createUserSchema, req.body)));
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(idParamSchema, req.params);
    const input = validate(updateUserSchema, req.body);
    res.json(await this.users.update(id, input, currentUser(req)));
  };

  public deactivate = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(idParamSchema, req.params);
    res.json(await this.users.deactivate(id, currentUser(req)));
  };
}
