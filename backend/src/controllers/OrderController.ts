import type { Request, Response } from 'express';

import { currentUser } from '../middlewares/auth.js';
import type { OrderService } from '../services/OrderService.js';
import { idParamSchema } from '../validators/common.js';
import {
  changeStatusSchema,
  createOrderSchema,
  listOrdersQuerySchema,
  orderCodeParamSchema,
  publicOrderSchema,
} from '../validators/orderValidators.js';
import { validate } from '../validators/validate.js';

export class OrderController {
  constructor(private readonly orders: OrderService) {}

  public list = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.orders.list(validate(listOrdersQuerySchema, req.query), currentUser(req)));
  };

  public get = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(idParamSchema, req.params);
    res.json(await this.orders.getById(id, currentUser(req)));
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    const input = validate(createOrderSchema, req.body);
    res.status(201).json(await this.orders.createByStaff(input, currentUser(req)));
  };

  public changeStatus = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(idParamSchema, req.params);
    const { status } = validate(changeStatusSchema, req.body);
    res.json(await this.orders.changeStatus(id, status, currentUser(req)));
  };

  // ----- vitrine -----
  public createPublic = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.orders.createPublic(validate(publicOrderSchema, req.body)));
  };

  public receipt = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.orders.getReceipt(validate(orderCodeParamSchema, req.params).code));
  };
}
