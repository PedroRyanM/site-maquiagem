import type { Request, Response } from 'express';

import type { CustomerService } from '../services/CustomerService.js';
import { idParamSchema, pageQuerySchema } from '../validators/common.js';
import { createCustomerSchema, updateCustomerSchema } from '../validators/inventoryValidators.js';
import { validate } from '../validators/validate.js';

export class CustomerController {
  constructor(private readonly customers: CustomerService) {}

  public list = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.customers.list(validate(pageQuerySchema, req.query)));
  };

  public get = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.customers.getById(validate(idParamSchema, req.params).id));
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.customers.create(validate(createCustomerSchema, req.body)));
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(idParamSchema, req.params);
    res.json(await this.customers.update(id, validate(updateCustomerSchema, req.body)));
  };

  public anonymize = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.customers.anonymize(validate(idParamSchema, req.params).id));
  };

  public remove = async (req: Request, res: Response): Promise<void> => {
    await this.customers.remove(validate(idParamSchema, req.params).id);
    res.status(204).end();
  };
}
