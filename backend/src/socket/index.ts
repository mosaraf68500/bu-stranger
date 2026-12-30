import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { logger } from '../core/logger.js';
import { TokenBucketLimiter } from '../core/rate-limiter.js';
import { callGateway } from '../modules/call/call.gateway.js';
import { chatGateway } from '../modules/chat/chat.gateway.js';
import { matchmakingGateway } from '../modules/matchmaking/matchmaking.gateway.js';
import { MatchmakingService } from '../modules/matchmaking/matchmaking.service.js';
import { moderationGateway } from '../modules/moderation/moderation.gateway.js';
import { ModerationService } from '../modules/moderation/moderation.service.js';
import { PresenceService } from '../modules/presence/presence.service.js';
import { randomAlias } from '../modules/session/alias.js';
import { SessionLifecycle } from '../modules/session/session.lifecycle.js';
import { SessionRegistry } from '../modules/session/session.registry.js';
import type { AppSocket, Gateway, IO, RealtimeContext } from './types.js';

const gateways: Gateway[] = [matchmakingGateway, chatGateway, callGateway, moderationGateway];

function clientIp(socket: AppSocket): string {
  if (env.TRUST_PROXY > 0) {
    const forwarded = socket.handshake.headers['x-forwarded-for'];
    const value = Array.isArray(forwarded) ? forwarded[0] : forwarded;
    const ips = value?.split(',').map((ip) => ip.trim()) ?? [];
    const ip = ips[ips.length - env.TRUST_PROXY];
    if (ip) return ip;
  }
  return socket.handshake.address;
}

export function createRealtimeServer(httpServer: HttpServer) {
  const io: IO = new Server(httpServer, {
    cors: { origin: env.CORS_ORIGINS, credentials: false },
    maxHttpBufferSize: 64 * 1024,
    pingInterval: 20_000,
    pingTimeout: 20_000,
    connectionStateRecovery: { maxDisconnectionDuration: 0 },
  });

  const matchmaking = new MatchmakingService({ relaxTopicAfterMs: 15_000 });
  const sessions = new SessionRegistry();
  const presence = new PresenceService(
    {
      online: () => io.engine.clientsCount,
      inSession: () => sessions.activeCount,
      waiting: () => matchmaking.waitingCounts(),
    },
    (payload) => io.emit('presence:update', payload),
  );
  const lifecycle = new SessionLifecycle(io, matchmaking, sessions, presence);
  lifecycle.startSweeping();

  const ctx: RealtimeContext = {
    io,
    matchmaking,
    sessions,
    lifecycle,
    presence,
    moderation: new ModerationService(),
    limiters: {
      chat: new TokenBucketLimiter({ capacity: 10, refillPerSecond: 2 }),
      signal: new TokenBucketLimiter({ capacity: 120, refillPerSecond: 30 }),
      queue: new TokenBucketLimiter({ capacity: 6, refillPerSecond: 0.5 }),
    },
  };

  io.on('connection', (socket) => {
    socket.data.alias = randomAlias();
    socket.data.ip = clientIp(socket);
    socket.emit('presence:update', presence.snapshot());
    presence.schedule();
    for (const register of gateways) register(socket, ctx);
  });

  logger.info('Realtime gateway ready');

  return {
    io,
    presence,
    async close() {
      lifecycle.stop();
      presence.stop();
      await io.close();
    },
  };
}
