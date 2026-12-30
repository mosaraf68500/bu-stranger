import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Topic } from '../../shared/contracts.js';
import { MatchmakingService, type QueueTicket } from './matchmaking.service.js';

const ticket = (socketId: string, overrides: Partial<QueueTicket> = {}): QueueTicket => ({
  socketId,
  mode: 'text',
  language: 'bn',
  topic: 'any' as Topic,
  enqueuedAt: Date.now(),
  avoid: new Set(),
  ...overrides,
});

describe('MatchmakingService', () => {
  it('pairs two strangers in the same channel, longest-waiting first', () => {
    const mm = new MatchmakingService();
    assert.equal(mm.enqueue(ticket('a', { enqueuedAt: 1 })), null);
    const pair = mm.enqueue(ticket('b', { enqueuedAt: 2 }));
    assert.equal(pair?.first.socketId, 'a');
    assert.equal(pair?.second.socketId, 'b');
    assert.equal(mm.isQueued('a'), false);
  });

  it('never mixes languages or modes', () => {
    const mm = new MatchmakingService();
    mm.enqueue(ticket('bn-text'));
    assert.equal(mm.enqueue(ticket('en-text', { language: 'en' })), null);
    assert.equal(mm.enqueue(ticket('bn-voice', { mode: 'voice' })), null);
    assert.deepEqual(mm.waitingCounts(), { 'text:bn': 1, 'text:en': 1, 'voice:bn': 1 });
  });

  it('prefers an exact topic match over an older compatible ticket', () => {
    const mm = new MatchmakingService();
    mm.enqueue(ticket('music-1', { topic: 'music', enqueuedAt: Date.now() - 2_000 }));
    mm.enqueue(ticket('study-1', { topic: 'study', enqueuedAt: Date.now() - 1_000 }));
    const pair = mm.enqueue(ticket('study-2', { topic: 'study' }));
    assert.equal(pair?.first.socketId, 'study-1');
    assert.equal(pair?.topic, 'study');
  });

  it('lets an "any" stranger match a specific topic and inherits it', () => {
    const mm = new MatchmakingService();
    mm.enqueue(ticket('tech', { topic: 'tech', enqueuedAt: 1 }));
    const pair = mm.enqueue(ticket('anyone', { topic: 'any' }));
    assert.equal(pair?.topic, 'tech');
  });

  it('keeps different topics apart until both have waited long enough', () => {
    const mm = new MatchmakingService({ relaxTopicAfterMs: 10_000 });
    const now = Date.now();
    mm.enqueue(ticket('music', { topic: 'music', enqueuedAt: now }));
    assert.equal(mm.enqueue(ticket('gaming', { topic: 'gaming', enqueuedAt: now })), null);
    assert.equal(mm.sweep().length, 0);

    // Once both have waited past the threshold they are paired (by the periodic sweep).
    const relaxed = new MatchmakingService({ relaxTopicAfterMs: 10_000 });
    relaxed.enqueue(ticket('music', { topic: 'music', enqueuedAt: now - 20_000 }));
    relaxed.enqueue(ticket('gaming', { topic: 'gaming', enqueuedAt: now - 5_000 }));
    assert.equal(relaxed.sweep().length, 0);
    const later = new MatchmakingService({ relaxTopicAfterMs: 4_000 });
    later.enqueue(ticket('music', { topic: 'music', enqueuedAt: now - 20_000 }));
    const pair = later.enqueue(ticket('gaming', { topic: 'gaming', enqueuedAt: now - 5_000 }));
    assert.equal(pair?.topic, 'any');
  });

  it('respects the avoid list (recent partner / reported user)', () => {
    const mm = new MatchmakingService();
    mm.enqueue(ticket('a'));
    assert.equal(mm.enqueue(ticket('b', { avoid: new Set(['a']) })), null);
    const pair = mm.enqueue(ticket('c'));
    assert.equal(pair?.first.socketId, 'a');
  });

  it('removing a ticket takes it out of the queue', () => {
    const mm = new MatchmakingService();
    mm.enqueue(ticket('a'));
    assert.equal(mm.remove('a'), true);
    assert.equal(mm.enqueue(ticket('b')), null);
  });
});
