/**
 * Realtime contract shared with the API.
 * Keep in sync with backend/src/shared/contracts.ts.
 */
export type ChatMode = 'text' | 'voice';
export type Language = 'bn' | 'en';
export type Topic = 'any' | 'casual' | 'study' | 'career' | 'tech' | 'gaming' | 'music' | 'sports' | 'life';
export type ChannelKey = `${ChatMode}:${Language}`;

export interface QueuePreferences {
  mode: ChatMode;
  language: Language;
  topic: Topic;
}

export type SessionEndReason = 'partner_left' | 'partner_disconnected' | 'reported';
export type ReportReason = 'spam' | 'abuse' | 'sexual' | 'underage' | 'other';

export interface MatchedPayload {
  sessionId: string;
  mode: ChatMode;
  language: Language;
  topic: Topic;
  you: { alias: string };
  partner: { alias: string };
  initiator: boolean;
  startedAt: number;
}

export interface ChatMessagePayload {
  id: string;
  text: string;
  sentAt: number;
}

export interface PresencePayload {
  online: number;
  inSession: number;
  waiting: Partial<Record<ChannelKey, number>>;
}

export type CallSignal =
  | { kind: 'offer' | 'answer'; payload: RTCSessionDescriptionInit }
  | { kind: 'ice'; payload: RTCIceCandidateInit }
  | { kind: 'mute'; payload: { muted: boolean } }
  | { kind: 'hangup'; payload?: null };

export type AckResponse<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

export interface ServerToClientEvents {
  'presence:update': (payload: PresencePayload) => void;
  'queue:waiting': (payload: { channel: ChannelKey; topic: Topic }) => void;
  'session:matched': (payload: MatchedPayload) => void;
  'session:ended': (payload: { reason: SessionEndReason }) => void;
  'chat:message': (payload: ChatMessagePayload) => void;
  'chat:typing': (payload: { typing: boolean }) => void;
  'call:signal': (payload: CallSignal) => void;
  notice: (payload: { code: string; message: string }) => void;
}

export interface ClientToServerEvents {
  'queue:join': (payload: QueuePreferences, ack?: (res: AckResponse) => void) => void;
  'queue:leave': () => void;
  'session:leave': () => void;
  'session:report': (payload: { reason: ReportReason; note?: string }, ack?: (res: AckResponse) => void) => void;
  'chat:send': (payload: { clientId: string; text: string }, ack?: (res: AckResponse<ChatMessagePayload>) => void) => void;
  'chat:typing': (typing: boolean) => void;
  'call:signal': (payload: CallSignal) => void;
}
