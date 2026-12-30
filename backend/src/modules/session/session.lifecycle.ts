import { logger } from '../../core/logger.js';
import type { QueueJoinPayload, SessionEndReason } from '../../shared/contracts.js';
import type { MatchPair, MatchmakingService } from '../matchmaking/matchmaking.service.js';
import type { PresenceService } from '../presence/presence.service.js';
import type { IO } from '../../socket/types.js';
import type { SessionRegistry } from './session.registry.js';

/**
 * Orchestrates the queue -> session -> end flow on top of the pure services,
 * and is the only place that emits lifecycle events to clients.
 */
export class SessionLifecycle {
  private sweepTimer: NodeJS.Timeout | null = null;

  constructor(
    private readonly io: IO,
    private readonly matchmaking: MatchmakingService,
    private readonly sessions: SessionRegistry,
    private readonly presence: PresenceService,
  ) {}

  startSweeping(intervalMs = 3_000) {
    this.sweepTimer = setInterval(() => {
      for (const pair of this.matchmaking.sweep()) this.begin(pair);
    }, intervalMs);
    this.sweepTimer.unref();
  }

  stop() {
    if (this.sweepTimer) clearInterval(this.sweepTimer);
  }

  join(socketId: string, prefs: QueueJoinPayload) {
    // "Next": leaving the current partner is implicit when re-queueing.
    this.end(socketId, 'partner_left');

    const pair = this.matchmaking.enqueue({
      socketId,
      ...prefs,
      enqueuedAt: Date.now(),
      avoid: this.sessions.avoidListFor(socketId),
    });

    if (pair) this.begin(pair);
    else this.io.to(socketId).emit('queue:waiting', { channel: `${prefs.mode}:${prefs.language}`, topic: prefs.topic });
    this.presence.schedule();
  }

  leaveQueue(socketId: string) {
    if (this.matchmaking.remove(socketId)) this.presence.schedule();
  }

  /** Ends the socket's session (if any) and tells the partner why. */
  end(socketId: string, reasonForPartner: SessionEndReason) {
    const session = this.sessions.endBySocket(socketId);
    if (!session) return;
    const partner = session.members[0] === socketId ? session.members[1] : session.members[0];
    // The leaver already knows; only the partner is told.
    this.io.to(partner).emit('session:ended', { reason: reasonForPartner });
    logger.debug({ session: session.id, durationMs: Date.now() - session.startedAt }, 'session ended');
    this.presence.schedule();
  }

  disconnect(socketId: string) {
    this.matchmaking.remove(socketId);
    this.end(socketId, 'partner_disconnected');
    this.sessions.forget(socketId);
    this.presence.schedule();
  }

  private begin(pair: MatchPair) {
    const a = this.io.sockets.sockets.get(pair.first.socketId);
    const b = this.io.sockets.sockets.get(pair.second.socketId);

    // A socket may have vanished between enqueue and match: put the survivor back.
    if (!a || !b) {
      const survivor = a ? pair.first : b ? pair.second : null;
      if (survivor) {
        const rematch = this.matchmaking.enqueue(survivor);
        if (rematch) this.begin(rematch);
      }
      return;
    }

    const session = this.sessions.create({
      mode: pair.first.mode,
      language: pair.first.language,
      topic: pair.topic,
      members: [a.id, b.id],
    });

    const base = {
      sessionId: session.id,
      mode: session.mode,
      language: session.language,
      topic: session.topic,
      startedAt: session.startedAt,
    };
    a.emit('session:matched', { ...base, you: { alias: a.data.alias }, partner: { alias: b.data.alias }, initiator: true });
    b.emit('session:matched', { ...base, you: { alias: b.data.alias }, partner: { alias: a.data.alias }, initiator: false });
    this.presence.schedule();
  }
}
