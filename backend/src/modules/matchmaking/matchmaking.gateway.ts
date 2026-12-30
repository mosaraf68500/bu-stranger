import { queueJoinSchema } from '../../shared/contracts.js';
import type { Gateway } from '../../socket/types.js';

export const matchmakingGateway: Gateway = (socket, ctx) => {
  socket.on('queue:join', (raw, ack) => {
    if (!ctx.limiters.queue.take(socket.id)) {
      ack?.({ ok: false, error: 'Slow down a little, then try again.' });
      return;
    }
    if (ctx.moderation.isOnCooldown(socket.data.ip)) {
      ack?.({ ok: false, error: 'You were reported several times. Matching is paused for a while.' });
      return;
    }
    const parsed = queueJoinSchema.safeParse(raw);
    if (!parsed.success) {
      ack?.({ ok: false, error: 'Invalid preferences.' });
      return;
    }
    ack?.({ ok: true });
    ctx.lifecycle.join(socket.id, parsed.data);
  });

  socket.on('queue:leave', () => ctx.lifecycle.leaveQueue(socket.id));

  socket.on('session:leave', () => {
    ctx.lifecycle.leaveQueue(socket.id);
    ctx.lifecycle.end(socket.id, 'partner_left');
  });

  socket.on('disconnect', () => {
    ctx.lifecycle.disconnect(socket.id);
    ctx.limiters.chat.forget(socket.id);
    ctx.limiters.signal.forget(socket.id);
    ctx.limiters.queue.forget(socket.id);
  });
};
