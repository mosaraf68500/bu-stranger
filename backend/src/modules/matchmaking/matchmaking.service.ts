import { channelKey, type ChannelKey, type ChatMode, type Language, type Topic } from '../../shared/contracts.js';

export interface QueueTicket {
  socketId: string;
  mode: ChatMode;
  language: Language;
  topic: Topic;
  enqueuedAt: number;
  /** Socket ids this ticket must not be paired with (recent partners, reported users). */
  avoid: ReadonlySet<string>;
}

export interface MatchPair {
  /** The ticket that waited longer; it becomes the call initiator. */
  first: QueueTicket;
  second: QueueTicket;
  topic: Topic;
}

export interface MatchmakingOptions {
  /** After both sides waited this long, topic preference is ignored (same language still required). */
  relaxTopicAfterMs: number;
}

/**
 * Pure, transport-agnostic matchmaking. One FIFO queue per channel (mode + language).
 * Language is a hard constraint, topic is a soft one.
 */
export class MatchmakingService {
  private readonly queues = new Map<ChannelKey, QueueTicket[]>();
  private readonly channelBySocket = new Map<string, ChannelKey>();

  constructor(private readonly options: MatchmakingOptions = { relaxTopicAfterMs: 15_000 }) {}

  enqueue(ticket: QueueTicket): MatchPair | null {
    this.remove(ticket.socketId);
    const key = channelKey(ticket.mode, ticket.language);
    const queue = this.queueFor(key);
    const now = Date.now();

    // Prefer an exact topic match, then any compatible ticket.
    let index = queue.findIndex((c) => this.compatible(ticket, c, now) && c.topic === ticket.topic);
    if (index === -1) index = queue.findIndex((c) => this.compatible(ticket, c, now));

    if (index !== -1) {
      const [partner] = queue.splice(index, 1);
      this.channelBySocket.delete(partner!.socketId);
      return this.toPair(partner!, ticket);
    }

    queue.push(ticket);
    this.channelBySocket.set(ticket.socketId, key);
    return null;
  }

  remove(socketId: string): boolean {
    const key = this.channelBySocket.get(socketId);
    if (!key) return false;
    this.channelBySocket.delete(socketId);
    const queue = this.queueFor(key);
    const index = queue.findIndex((t) => t.socketId === socketId);
    if (index !== -1) queue.splice(index, 1);
    return true;
  }

  isQueued(socketId: string) {
    return this.channelBySocket.has(socketId);
  }

  /** Re-check waiting tickets, e.g. after topic preferences have relaxed. */
  sweep(): MatchPair[] {
    const pairs: MatchPair[] = [];
    const now = Date.now();

    for (const queue of this.queues.values()) {
      for (let i = 0; i < queue.length; i++) {
        for (let j = i + 1; j < queue.length; j++) {
          const a = queue[i]!;
          const b = queue[j]!;
          if (!this.compatible(a, b, now)) continue;
          queue.splice(j, 1);
          queue.splice(i, 1);
          this.channelBySocket.delete(a.socketId);
          this.channelBySocket.delete(b.socketId);
          pairs.push(this.toPair(a, b));
          i--;
          break;
        }
      }
    }
    return pairs;
  }

  waitingCounts(): Record<ChannelKey, number> {
    const counts = {} as Record<ChannelKey, number>;
    for (const [key, queue] of this.queues) counts[key] = queue.length;
    return counts;
  }

  private compatible(a: QueueTicket, b: QueueTicket, now: number) {
    if (a.socketId === b.socketId) return false;
    if (a.avoid.has(b.socketId) || b.avoid.has(a.socketId)) return false;
    if (a.topic === b.topic || a.topic === 'any' || b.topic === 'any') return true;
    const relax = this.options.relaxTopicAfterMs;
    return now - a.enqueuedAt >= relax && now - b.enqueuedAt >= relax;
  }

  private toPair(waiting: QueueTicket, incoming: QueueTicket): MatchPair {
    const [first, second] = waiting.enqueuedAt <= incoming.enqueuedAt ? [waiting, incoming] : [incoming, waiting];
    let topic: Topic = 'any';
    if (first.topic === second.topic) topic = first.topic;
    else if (first.topic === 'any') topic = second.topic;
    else if (second.topic === 'any') topic = first.topic;
    return { first, second, topic };
  }

  private queueFor(key: ChannelKey) {
    let queue = this.queues.get(key);
    if (!queue) {
      queue = [];
      this.queues.set(key, queue);
    }
    return queue;
  }
}
