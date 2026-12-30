import { createServer } from 'node:http';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './core/logger.js';
import { InMemoryRecapRepository, MongoRecapRepository } from './modules/recap/recap.repository.js';
import type { PresencePayload } from './shared/contracts.js';
import { createRealtimeServer } from './socket/index.js';

async function bootstrap() {
  const dbConnected = await connectDatabase();
  const recapRepository = dbConnected ? new MongoRecapRepository() : new InMemoryRecapRepository();

  // The realtime server needs the HTTP server and the app needs presence: resolve lazily.
  let getPresence: () => PresencePayload = () => ({ online: 0, inSession: 0, waiting: {} as PresencePayload['waiting'] });
  const app = createApp({ recapRepository, getPresence: () => getPresence() });
  const httpServer = createServer(app);
  const realtime = createRealtimeServer(httpServer);
  getPresence = () => realtime.presence.snapshot();

  httpServer.listen(env.PORT, () => {
    logger.info(`API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
  });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'Shutting down');
    const force = setTimeout(() => process.exit(1), 10_000).unref();
    await realtime.close();
    httpServer.close();
    await disconnectDatabase();
    clearTimeout(force);
    process.exit(0);
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

bootstrap().catch((error) => {
  logger.fatal({ err: error }, 'Failed to start');
  process.exit(1);
});
