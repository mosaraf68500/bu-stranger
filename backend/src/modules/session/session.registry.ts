import { randomUUID } from 'node:crypto';
import type { ChatMode, Language, Topic } from '../../shared/contracts.js';

export interface StrangerSession {
  id: string;
  mode: ChatMode;
  language: Language;
  topic: Topic;
  members: readonly [string, string];
  startedAt: number;
}

const RECENT_PARTNER_LIMIT = 3;

/** Tracks live 1:1 sessions and who was recently paired with whom. */
export class SessionRegistry {
  private readonly sessions = new Map<string, StrangerSession>();
  private readonly sessionBySocket = new Map<string, string>();
  private readonly recentPartners = new Map<string, string[]>();
  private readonly blocked = new Map<string, Set<string>>();

  create(input: Omit<StrangerSession, 'id' | 'startedAt'>): StrangerSession {
    const session: StrangerSession = { ...input, id: randomUUID(), startedAt: Date.now() };
    this.sessions.set(session.id, session);
    const [a, b] = session.members;
    this.sessionBySocket.set(a, session.id);
    this.sessionBySocket.set(b, session.id);
    this.remember(a, b);
    this.remember(b, a);
    return session;
  }

  getBySocket(socketId: string): StrangerSession | undefined {
    const id = this.sessionBySocket.get(socketId);
    return id ? this.sessions.get(id) : undefined;
  }

  partnerOf(socketId: string): string | undefined {
    const session = this.getBySocket(socketId);
    if (!session) return undefined;
    return session.members[0] === socketId ? session.members[1] : session.members[0];
  }

  /** Ends the session the socket belongs to and returns it (or undefined). */
  endBySocket(socketId: string): StrangerSession | undefined {
    const session = this.getBySocket(socketId);
    if (!session) return undefined;
    this.sessions.delete(session.id);
    for (const member of session.members) this.sessionBySocket.delete(member);
    return session;
  }

  block(socketId: string, other: string) {
    const set = this.blocked.get(socketId) ?? new Set<string>();
    set.add(other);
    this.blocked.set(socketId, set);
  }

  /** Socket ids this socket should not be matched with right away. */
  avoidListFor(socketId: string): Set<string> {
    return new Set([...(this.recentPartners.get(socketId) ?? []).slice(-1), ...(this.blocked.get(socketId) ?? [])]);
  }

  forget(socketId: string) {
    this.recentPartners.delete(socketId);
    this.blocked.delete(socketId);
  }

  get activeCount() {
    return this.sessions.size;
  }

  private remember(socketId: string, partner: string) {
    const list = this.recentPartners.get(socketId) ?? [];
    list.push(partner);
    this.recentPartners.set(socketId, list.slice(-RECENT_PARTNER_LIMIT));
  }
}
