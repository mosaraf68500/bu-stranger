import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { RecapController } from './recap.controller.js';
import type { RecapRepository } from './recap.repository.js';
import { RecapService } from './recap.service.js';

export function createRecapRouter(repository: RecapRepository) {
  const controller = new RecapController(new RecapService(repository));
  const router = Router();

  const createLimiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: { code: 'RATE_LIMITED', message: 'Too many recaps. Try again in a few minutes.' } },
  });

  router.get('/stats', controller.stats);
  router.post('/', createLimiter, controller.create);
  router.get('/:id', controller.getOne);

  return router;
}
