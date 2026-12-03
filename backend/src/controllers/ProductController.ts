import type { Request, Response } from 'express';
import { z } from 'zod';

import { currentUser } from '../middlewares/auth.js';
import type { ProductService } from '../services/ProductService.js';
import {
  createProductSchema,
  listProductsQuerySchema,
  priceSuggestionQuerySchema,
  updateProductSchema,
} from '../validators/catalogValidators.js';
import { idParamSchema } from '../validators/common.js';
import { validate } from '../validators/validate.js';

const slugParamSchema = z.object({ slug: z.string().min(1).max(160) });

export class ProductController {
  constructor(private readonly products: ProductService) {}

  // ----- painel (autenticado) -----
  public list = async (req: Request, res: Response): Promise<void> => {
    const query = validate(listProductsQuerySchema, req.query);
    res.json(await this.products.list(query, currentUser(req).role));
  };

  public get = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(idParamSchema, req.params);
    res.json(await this.products.getById(id, currentUser(req).role));
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.products.create(validate(createProductSchema, req.body)));
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(idParamSchema, req.params);
    res.json(await this.products.update(id, validate(updateProductSchema, req.body)));
  };

  public remove = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.products.remove(validate(idParamSchema, req.params).id));
  };

  public suggestPrice = (req: Request, res: Response): void => {
    const { cost } = validate(priceSuggestionQuerySchema, req.query);
    res.json(this.products.suggestPrice(cost));
  };

  // ----- vitrine (pública) -----
  public listPublic = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.products.list(validate(listProductsQuerySchema, req.query), 'PUBLIC'));
  };

  public getPublic = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.products.getBySlug(validate(slugParamSchema, req.params).slug));
  };
}
