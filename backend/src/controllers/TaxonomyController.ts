import type { Request, Response } from 'express';

import type { TaxonomyService } from '../services/TaxonomyService.js';
import { taxonomySchema } from '../validators/catalogValidators.js';
import { idParamSchema, pageQuerySchema } from '../validators/common.js';
import { validate } from '../validators/validate.js';

/** Um controller reutilizado por categorias, marcas e tags (o serviço injetado muda). */
export class TaxonomyController {
  constructor(private readonly service: TaxonomyService) {}

  public list = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.service.list(validate(pageQuerySchema, req.query)));
  };

  public all = async (_req: Request, res: Response): Promise<void> => {
    res.json(await this.service.findAll());
  };

  public get = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.service.getById(validate(idParamSchema, req.params).id));
  };

  public create = async (req: Request, res: Response): Promise<void> => {
    res.status(201).json(await this.service.createFromInput(validate(taxonomySchema, req.body)));
  };

  public update = async (req: Request, res: Response): Promise<void> => {
    const { id } = validate(idParamSchema, req.params);
    res.json(await this.service.updateFromInput(id, validate(taxonomySchema, req.body)));
  };

  public remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.delete(validate(idParamSchema, req.params).id);
    res.status(204).end();
  };
}
