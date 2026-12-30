'use client';

import { useCallback, useEffect, useReducer, useRef } from 'react';
import { useRealtime } from '@/shared/providers/realtime-provider';
import type {
  ChatMessagePayload,
  ChatMode,
  MatchedPayload,
  QueuePreferences,
  ReportReason,
  SessionEndReason,
} from '@/shared/types/contracts';

export type SessionStatus = 'idle' | 'searching' | 'connected' | 'ended';

export interface ChatItem {
  id: string;
  from: 'me' | 'stranger';
  text: string;
  at: number;
  state?: 'sending' | 'sent' | 'failed';
}

interface State {
  status: SessionStatus;
  prefs: QueuePreferences | null;
  match: MatchedPayload | null;
  messages: ChatItem[];
  partnerTyping: boolean;
  endReason: SessionEndReason | 'you_left' | null;
  error: string | null;
  searchStartedAt: number | null;
}

type Action =
  | { type: 'search'; prefs: QueuePreferences; at: number }
  | { type: 'matched'; match: MatchedPayload }
  | { type: 'ended'; reason: State['endReason'] }
  | { type: 'stop' }
  | { type: 'incoming'; message: ChatMessagePayload }
  | { type: 'outgoing'; item: ChatItem }
  | { type: 'delivery'; clientId: string; state: 'sent' | 'failed'; serverId?: string }
  | { type: 'typing'; typing: boolean }
  | { type: 'error'; error: string | null };

const initialState: State = {
  status: 'idle',
  prefs: null,
  match: null,
  messages: [],
  partnerTyping: false,
  endReason: null,
  error: null,
  searchStartedAt: null,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'search':
      return { ...initialState, status: 'searching', prefs: action.prefs, searchStartedAt: action.at };
    case 'matched':
      return { ...state, status: 'connected', match: action.match, messages: [], partnerTyping: false, endReason: null, error: null };
    case 'ended':
      if (state.status !== 'connected') return state;
      return { ...state, status: 'ended', endReason: action.reason, partnerTyping: false };
    case 'stop':
      return { ...initialState, prefs: state.prefs };
    case 'incoming':
      return {
        ...state,
        partnerTyping: false,
        messages: [...state.messages, { id: action.message.id, from: 'stranger', text: action.message.text, at: action.message.sentAt }],
      };
    case 'outgoing':
      return { ...state, messages: [...state.messages, action.item] };
    case 'delivery':
      return {
        ...state,
        messages: state.messages.map((m) => (m.id === action.clientId ? { ...m, state: action.state } : m)),
      };
    case 'typing':
      return { ...state, partnerTyping: action.typing };
    case 'error':
      return { ...state, error: action.error };
  }
}

/**
 * State machine for one anonymous 1:1 session: idle -> searching -> connected -> ended.
 * Shared by text and voice modes (voice adds WebRTC on top, see modules/call).
 */
export function useStrangerSession(mode: ChatMode) {
  const { socket, connected } = useRealtime();
  const [state, dispatch] = useReducer(reducer, initialState);
  const statusRef = useRef(state.status);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingSent = useRef(false);

  useEffect(() => {
    statusRef.current = state.status;
  }, [state.status]);

  useEffect(() => {
    if (!socket) return;
    const onMatched = (match: MatchedPayload) => {
      if (match.mode === mode) dispatch({ type: 'matched', match });
    };
    const onEnded = ({ reason }: { reason: SessionEndReason }) => dispatch({ type: 'ended', reason });
    const onMessage = (message: ChatMessagePayload) => dispatch({ type: 'incoming', message });
    const onTyping = ({ typing }: { typing: boolean }) => dispatch({ type: 'typing', typing });
    const onDisconnect = () => {
      if (statusRef.current === 'connected') dispatch({ type: 'ended', reason: 'partner_disconnected' });
      else if (statusRef.current === 'searching') dispatch({ type: 'stop' });
    };

    socket.on('session:matched', onMatched);
    socket.on('session:ended', onEnded);
    socket.on('chat:message', onMessage);
    socket.on('chat:typing', onTyping);
    socket.on('disconnect', onDisconnect);

    return () => {
      socket.off('session:matched', onMatched);
      socket.off('session:ended', onEnded);
      socket.off('chat:message', onMessage);
      socket.off('chat:typing', onTyping);
      socket.off('disconnect', onDisconnect);
      // Navigating away (or the route being hidden) always leaves the queue/session.
      if (statusRef.current === 'searching') socket.emit('queue:leave');
      if (statusRef.current === 'connected') socket.emit('session:leave');
      dispatch({ type: 'stop' });
    };
  }, [socket, mode]);

  const start = useCallback(
    (prefs: Omit<QueuePreferences, 'mode'>) => {
      if (!socket) return;
      const full = { ...prefs, mode };
      dispatch({ type: 'search', prefs: full, at: Date.now() });
      socket.emit('queue:join', full, (res) => {
        if (!res.ok) {
          dispatch({ type: 'stop' });
          dispatch({ type: 'error', error: res.error });
        }
      });
    },
    [socket, mode],
  );

  /** Leave the current stranger and immediately look for a new one. */
  const next = useCallback(() => {
    if (state.prefs) start(state.prefs);
  }, [start, state.prefs]);

  const stop = useCallback(() => {
    if (!socket) return;
    if (statusRef.current === 'searching') socket.emit('queue:leave');
    if (statusRef.current === 'connected') socket.emit('session:leave');
    dispatch({ type: 'stop' });
  }, [socket]);

  /** Ends the chat but keeps the transcript visible. */
  const leave = useCallback(() => {
    if (!socket || statusRef.current !== 'connected') return;
    socket.emit('session:leave');
    dispatch({ type: 'ended', reason: 'you_left' });
  }, [socket]);

  const setTyping = useCallback(
    (typing: boolean) => {
      if (!socket || statusRef.current !== 'connected') return;
      if (typingTimer.current) clearTimeout(typingTimer.current);
      if (typing && !typingSent.current) {
        socket.emit('chat:typing', true);
        typingSent.current = true;
      }
      typingTimer.current = setTimeout(
        () => {
          if (typingSent.current) socket.emit('chat:typing', false);
          typingSent.current = false;
        },
        typing ? 2_000 : 0,
      );
    },
    [socket],
  );

  const send = useCallback(
    (raw: string) => {
      const text = raw.trim();
      if (!socket || !text || statusRef.current !== 'connected') return;
      const clientId = crypto.randomUUID();
      dispatch({ type: 'outgoing', item: { id: clientId, from: 'me', text, at: Date.now(), state: 'sending' } });
      setTyping(false);
      let settled = false;
      const timer = setTimeout(() => {
        settled = true;
        dispatch({ type: 'delivery', clientId, state: 'failed' });
      }, 8_000);
      socket.emit('chat:send', { clientId, text }, (res) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        dispatch({ type: 'delivery', clientId, state: res.ok ? 'sent' : 'failed' });
        if (!res.ok) dispatch({ type: 'error', error: res.error });
      });
    },
    [socket, setTyping],
  );

  const report = useCallback(
    (reason: ReportReason) =>
      new Promise<void>((resolve) => {
        if (!socket) return resolve();
        socket.emit('session:report', { reason }, () => {
          dispatch({ type: 'ended', reason: 'reported' });
          resolve();
        });
      }),
    [socket],
  );

  const clearError = useCallback(() => dispatch({ type: 'error', error: null }), []);

  return { ...state, connected, socket, start, next, stop, leave, send, setTyping, report, clearError };
}

export type StrangerSession = ReturnType<typeof useStrangerSession>;
