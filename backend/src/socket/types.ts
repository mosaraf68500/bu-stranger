import type { Server, Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents, SocketData } from '../shared/contracts.js';
import type { TokenBucketLimiter } from '../core/rate-limiter.js';
import type { MatchmakingService } from '../modules/matchmaking/matchmaking.service.js';
import type { ModerationService } from '../modules/moderation/moderation.service.js';
import type { PresenceService } from '../modules/presence/presence.service.js';
import type { SessionLifecycle } from '../modules/session/session.lifecycle.js';
import type { SessionRegistry } from '../modules/session/session.registry.js';

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
type InterServerEvents = {};

export type IO = Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
export type AppSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

export interface RealtimeContext {
  io: IO;
  matchmaking: MatchmakingService;
  sessions: SessionRegistry;
  lifecycle: SessionLifecycle;
  moderation: ModerationService;
  presence: PresenceService;
  limiters: {
    chat: TokenBucketLimiter;
    signal: TokenBucketLimiter;
    queue: TokenBucketLimiter;
  };
}

export type Gateway = (socket: AppSocket, ctx: RealtimeContext) => void;
