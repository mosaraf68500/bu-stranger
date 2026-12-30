import { createHash } from 'node:crypto';
import { isDatabaseConnected } from '../../config/database.js';
import { logger } from '../../core/logger.js';
import type { StrangerSession } from '../session/session.registry.js';
import { ReportModel } from './report.model.js';

const REPORT_WINDOW_MS = 60 * 60 * 1000;
const REPORTS_BEFORE_COOLDOWN = 3;
const COOLDOWN_MS = 30 * 60 * 1000;

const hashIp = (ip: string) => createHash('sha256').update(`bu-stranger:${ip}`).digest('hex').slice(0, 32);

/**
 * Lightweight anonymous moderation: reports are persisted (hashed) and an IP that
 * collects several reports within an hour is put on a temporary matchmaking cooldown.
 */
export class ModerationService {
  private readonly reportsByIp = new Map<string, number[]>();
  private readonly cooldownUntil = new Map<string, number>();

  isOnCooldown(ip: string): boolean {
    const until = this.cooldownUntil.get(ip);
    if (!until) return false;
    if (until < Date.now()) {
      this.cooldownUntil.delete(ip);
      return false;
    }
    return true;
  }

  async report(input: {
    session: StrangerSession;
    reporterIp: string;
    reportedIp: string;
    reason: string;
    note?: string | undefined;
  }) {
    const now = Date.now();
    const recent = (this.reportsByIp.get(input.reportedIp) ?? []).filter((t) => now - t < REPORT_WINDOW_MS);
    recent.push(now);
    this.reportsByIp.set(input.reportedIp, recent);
    if (recent.length >= REPORTS_BEFORE_COOLDOWN) {
      this.cooldownUntil.set(input.reportedIp, now + COOLDOWN_MS);
      logger.warn({ reported: hashIp(input.reportedIp) }, 'Reported user placed on cooldown');
    }

    if (!isDatabaseConnected()) return;
    try {
      await ReportModel.create({
        sessionId: input.session.id,
        reason: input.reason,
        note: input.note,
        mode: input.session.mode,
        language: input.session.language,
        reporterHash: hashIp(input.reporterIp),
        reportedHash: hashIp(input.reportedIp),
      });
    } catch (error) {
      logger.error({ err: error }, 'Failed to persist report');
    }
  }
}
