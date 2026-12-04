import type { Request, Response } from 'express';
import { z } from 'zod';

import { currentUser } from '../middlewares/auth.js';
import { ReportService } from '../services/ReportService.js';
import { localDateSchema } from '../validators/common.js';
import { validate } from '../validators/validate.js';

const rangeQuerySchema = z.object({
  from: localDateSchema.optional(),
  to: localDateSchema.optional(),
});

export class ReportController {
  constructor(private readonly reports: ReportService) {}

  public dashboard = async (req: Request, res: Response): Promise<void> => {
    const { from, to } = validate(rangeQuerySchema, req.query);
    const range = ReportService.resolveRange(from, to);
    res.json(await this.reports.dashboard(range, currentUser(req).role));
  };
}
