'use client';

import { io, type Socket } from 'socket.io-client';
import { browserApiUrl } from '@/shared/config/env';
import type { ClientToServerEvents, ServerToClientEvents } from '@/shared/types/contracts';

export type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

let socket: AppSocket | null = null;

/** One realtime connection per tab, shared by every feature module. */
export function getSocket(): AppSocket {
  if (!socket) {
    socket = io(browserApiUrl(), {
      transports: ['websocket', 'polling'],
      reconnectionDelayMax: 5_000,
    });
  }
  return socket;
}
