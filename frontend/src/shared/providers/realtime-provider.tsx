'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getSocket, type AppSocket } from '@/shared/lib/socket';
import type { PresencePayload } from '@/shared/types/contracts';

interface RealtimeState {
  socket: AppSocket | null;
  connected: boolean;
  presence: PresencePayload | null;
}

const RealtimeContext = createContext<RealtimeState>({ socket: null, connected: false, presence: null });

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<RealtimeState>({ socket: null, connected: false, presence: null });

  useEffect(() => {
    const socket = getSocket();
    const sync = () => setState((s) => ({ ...s, socket, connected: socket.connected }));
    const onPresence = (presence: PresencePayload) => setState((s) => ({ ...s, presence }));

    socket.on('connect', sync);
    socket.on('disconnect', sync);
    socket.on('presence:update', onPresence);
    if (!socket.connected) socket.connect();
    queueMicrotask(sync);

    return () => {
      socket.off('connect', sync);
      socket.off('disconnect', sync);
      socket.off('presence:update', onPresence);
    };
  }, []);

  return <RealtimeContext value={state}>{children}</RealtimeContext>;
}

export const useRealtime = () => useContext(RealtimeContext);

export function usePresence() {
  const { presence, connected } = useRealtime();
  return { presence, connected };
}
