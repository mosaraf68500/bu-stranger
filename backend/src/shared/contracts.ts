/**
 * Realtime contract shared with the web client.
 * Keep in sync with frontend/src/shared/types/contracts.ts.
 */
import { z } from 'zod';

export const MODES = ['text', 'voice'] as const;
export const LANGUAGES = ['bn', 'en'] as const;
export const TOPICS = ['any', 'casual', 'study', 'career', 'tech', 'gaming', 'music', 'sports', 'life'] as const;

export type ChatMode = (typeof MODES)[number];
export type Language = (typeof LANGUAGES)[number];
export type Topic = (typeof TOPICS)[number];
export type ChannelKey = `${ChatMode}:${Language}`;

export const channelKey = (mode: ChatMode, language: Language): ChannelKey => `${mode}:${language}`;

export const queueJoinSchema = z.object({
  mode: z.enum(MODES),
  language: z.enum(LANGUAGES),
  topic: z.enum(TOPICS).default('any'),
});
export type QueueJoinPayload = z.infer<typeof queueJoinSchema>;

export const chatSendSchema = z.object({
  clientId: z.string().min(1).max(64),
  text: z.string().trim().min(1).max(1000),
});

export const callSignalSchema = z.object({
  kind: z.enum(['offer', 'answer', 'ice', 'hangup', 'mute']),
  payload: z.unknown(),
});
export type CallSignal = z.infer<typeof callSignalSchema>;

export const reportSchema = z.object({
  reason: z.enum(['spam', 'abuse', 'sexual', 'underage', 'other']),
  note: z.string().trim().max(300).optional(),
});

export type SessionEndReason = 'partner_left' | 'partner_disconnected' | 'reported';

export interface MatchedPayload {
  sessionId: string;
  mode: ChatMode;
  language: Language;
  topic: Topic;
  you: { alias: string };
  partner: { alias: string };
  /** The initiator creates the WebRTC offer in voice sessions. */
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
  waiting: Record<ChannelKey, number>;
}

export type Ack<T = undefined> = (response: { ok: true; data?: T } | { ok: false; error: string }) => void;

export interface ServerToClientEvents {
  'presence:update': (payload: PresencePayload) => void;
  'queue:waiting': (payload: { channel: ChannelKey; topic: Topic }) => void;
  'session:matched': (payload: MatchedPayload) => void;
  'session:ended': (payload: { reason: SessionEndReason }) => void;
  'chat:message': (payload: ChatMessagePayload) => void;
  'chat:typing': (payload: { typing: boolean }) => void;
  'call:signal': (payload: CallSignal) => void;
  'notice': (payload: { code: string; message: string }) => void;
}

export interface ClientToServerEvents {
  'queue:join': (payload: unknown, ack?: Ack) => void;
  'queue:leave': () => void;
  'session:leave': () => void;
  'session:report': (payload: unknown, ack?: Ack) => void;
  'chat:send': (payload: unknown, ack?: Ack<ChatMessagePayload>) => void;
  'chat:typing': (typing: unknown) => void;
  'call:signal': (payload: unknown) => void;
}

export interface SocketData {
  alias: string;
  ip: string;
}
