import type { Request, Response } from 'express';
import { AppError } from '../../core/errors.js';
import { createRecapSchema, recapIdSchema } from './recap.schema.js';
import type { RecapService } from './recap.service.js';

export class RecapController {
  constructor(private readonly service: RecapService) {}

  create = async (req: Request, res: Response) => {
    const input = createRecapSchema.parse(req.body);
    const recap = await this.service.create(input);
    res.status(201).json({ data: recap });
  };

  getOne = async (req: Request, res: Response) => {
    const id = recapIdSchema.safeParse(req.params.id);
    if (!id.success) throw AppError.notFound('Recap not found');
    const recap = await this.service.get(id.data, { countView: req.query.view === '1' });
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=600').json({ data: recap });
  };

  stats = async (_req: Request, res: Response) => {
    res.json({ data: await this.service.stats() });
  };
}
