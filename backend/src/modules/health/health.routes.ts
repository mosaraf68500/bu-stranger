import { Router } from 'express';
import { isDatabaseConnected } from '../../config/database.js';
import type { PresencePayload } from '../../shared/contracts.js';

export function createHealthRouter(getPresence: () => PresencePayload) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      uptime: Math.round(process.uptime()),
      database: isDatabaseConnected() ? 'connected' : 'memory',
    });
  });

  router.get('/presence', (_req, res) => {
    res.set('Cache-Control', 'no-store').json({ data: getPresence() });
  });

  return router;
}
