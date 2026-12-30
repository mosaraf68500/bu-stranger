import type { PresencePayload } from '../../shared/contracts.js';

export interface PresenceSource {
  online: () => number;
  inSession: () => number;
  waiting: () => PresencePayload['waiting'];
}

/**
 * Builds presence snapshots and coalesces broadcasts so a burst of joins/leaves
 * produces at most one update per interval.
 */
export class PresenceService {
  private pending: NodeJS.Timeout | null = null;
  private lastSerialized = '';

  constructor(
    private readonly source: PresenceSource,
    private readonly broadcast: (payload: PresencePayload) => void,
    private readonly intervalMs = 1_500,
  ) {}

  snapshot(): PresencePayload {
    return {
      online: this.source.online(),
      inSession: this.source.inSession() * 2,
      waiting: this.source.waiting(),
    };
  }

  schedule() {
    if (this.pending) return;
    this.pending = setTimeout(() => {
      this.pending = null;
      const snap = this.snapshot();
      const serialized = JSON.stringify(snap);
      if (serialized === this.lastSerialized) return;
      this.lastSerialized = serialized;
      this.broadcast(snap);
    }, this.intervalMs);
  }

  stop() {
    if (this.pending) clearTimeout(this.pending);
    this.pending = null;
  }
}
