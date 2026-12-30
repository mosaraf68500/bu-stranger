import { randomUUID } from 'node:crypto';
import { chatSendSchema } from '../../shared/contracts.js';
import type { Gateway } from '../../socket/types.js';

/** Relays text messages between the two members of a session. Messages are never stored. */
export const chatGateway: Gateway = (socket, ctx) => {
  socket.on('chat:send', (raw, ack) => {
    const partner = ctx.sessions.partnerOf(socket.id);
    if (!partner) {
      ack?.({ ok: false, error: 'You are not connected to anyone.' });
      return;
    }
    if (!ctx.limiters.chat.take(socket.id)) {
      ack?.({ ok: false, error: 'You are sending messages too fast.' });
      return;
    }
    const parsed = chatSendSchema.safeParse(raw);
    if (!parsed.success) {
      ack?.({ ok: false, error: 'Message must be 1–1000 characters.' });
      return;
    }

    const message = { id: randomUUID(), text: parsed.data.text, sentAt: Date.now() };
    ctx.io.to(partner).emit('chat:message', message);
    ack?.({ ok: true, data: message });
  });

  socket.on('chat:typing', (typing) => {
    const partner = ctx.sessions.partnerOf(socket.id);
    if (partner) ctx.io.to(partner).emit('chat:typing', { typing: typing === true });
  });
};
