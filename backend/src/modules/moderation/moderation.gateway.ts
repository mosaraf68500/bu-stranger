import { reportSchema } from '../../shared/contracts.js';
import type { Gateway } from '../../socket/types.js';

export const moderationGateway: Gateway = (socket, ctx) => {
  socket.on('session:report', async (raw, ack) => {
    const parsed = reportSchema.safeParse(raw);
    const session = ctx.sessions.getBySocket(socket.id);
    const partnerId = ctx.sessions.partnerOf(socket.id);
    if (!parsed.success || !session || !partnerId) {
      ack?.({ ok: false, error: 'Nothing to report.' });
      return;
    }

    const partner = ctx.io.sockets.sockets.get(partnerId);
    ctx.sessions.block(socket.id, partnerId);
    ctx.lifecycle.end(socket.id, 'reported');

    await ctx.moderation.report({
      session,
      reporterIp: socket.data.ip,
      reportedIp: partner?.data.ip ?? 'unknown',
      reason: parsed.data.reason,
      note: parsed.data.note,
    });
    ack?.({ ok: true });
  });
};
