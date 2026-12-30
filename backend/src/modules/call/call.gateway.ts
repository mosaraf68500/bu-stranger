import { callSignalSchema } from '../../shared/contracts.js';
import type { Gateway } from '../../socket/types.js';

const MAX_SIGNAL_BYTES = 16 * 1024;

/**
 * WebRTC signaling relay. Audio itself flows peer-to-peer (or via TURN);
 * the server only forwards SDP offers/answers and ICE candidates within a voice session.
 */
export const callGateway: Gateway = (socket, ctx) => {
  socket.on('call:signal', (raw) => {
    const session = ctx.sessions.getBySocket(socket.id);
    if (!session || session.mode !== 'voice') return;
    if (!ctx.limiters.signal.take(socket.id)) return;

    const parsed = callSignalSchema.safeParse(raw);
    if (!parsed.success) return;
    if (JSON.stringify(parsed.data.payload ?? null).length > MAX_SIGNAL_BYTES) return;

    const partner = ctx.sessions.partnerOf(socket.id);
    if (partner) ctx.io.to(partner).emit('call:signal', parsed.data);
  });
};
