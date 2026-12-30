import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/error-handler.js';
import { createCallRouter } from './modules/call/call.routes.js';
import { createHealthRouter } from './modules/health/health.routes.js';
import type { RecapRepository } from './modules/recap/recap.repository.js';
import { createRecapRouter } from './modules/recap/recap.routes.js';
import type { PresencePayload } from './shared/contracts.js';

export interface AppDependencies {
  recapRepository: RecapRepository;
  getPresence: () => PresencePayload;
}

export function createApp(deps: AppDependencies) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGINS }));
  app.use(express.json({ limit: '16kb' }));

  const api = express.Router();
  api.use(createHealthRouter(deps.getPresence));
  api.use('/call', createCallRouter());
  api.use('/recaps', createRecapRouter(deps.recapRepository));

  app.use('/api/v1', api);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
