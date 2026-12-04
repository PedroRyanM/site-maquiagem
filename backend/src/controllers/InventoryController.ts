import type { Request, Response } from 'express';

import { currentUser } from '../middlewares/auth.js';
import type { InventoryService } from '../services/InventoryService.js';
import {
  listMovementsQuerySchema,
  stockMovementSchema,
} from '../validators/inventoryValidators.js';
import { validate } from '../validators/validate.js';

export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  public move = async (req: Request, res: Response): Promise<void> => {
    const input = validate(stockMovementSchema, req.body);
    res.status(201).json(await this.inventory.move(input, currentUser(req)));
  };

  public history = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.inventory.history(validate(listMovementsQuerySchema, req.query)));
  };
}
