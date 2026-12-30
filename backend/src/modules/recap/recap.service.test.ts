import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createRecapSchema } from './recap.schema.js';
import { derivePersona, deriveScore, recapYear } from './recap.service.js';

const input = (overrides: Record<string, unknown> = {}) =>
  createRecapSchema.parse({ role: 'student', dailyFocus: 'Classes', studyRating: 3, sportsRating: 3, mood: 'peaceful', ...overrides });

describe('recap derivation', () => {
  it('assigns personas from ratings and mood', () => {
    assert.equal(derivePersona(input({ studyRating: 5, sportsRating: 4 })), 'all_rounder');
    assert.equal(derivePersona(input({ studyRating: 5, sportsRating: 1 })), 'knowledge_hunter');
    assert.equal(derivePersona(input({ sportsRating: 5 })), 'field_warrior');
    assert.equal(derivePersona(input({ mood: 'tough' })), 'comeback_story');
    assert.equal(derivePersona(input({ mood: 'grind' })), 'silent_grinder');
    assert.equal(derivePersona(input({ mood: 'rollercoaster' })), 'explorer');
  });

  it('keeps the score within 42–99 and rewards extra answers', () => {
    const low = deriveScore(input({ studyRating: 1, sportsRating: 1, mood: 'rollercoaster' }));
    const high = deriveScore(input({ studyRating: 5, sportsRating: 5, mood: 'breakthrough', skill: 'x', highlight: 'y', nextGoal: 'z' }));
    assert.ok(low >= 42 && high <= 99 && high > low);
    assert.ok(deriveScore(input({ skill: 'Coding' })) > deriveScore(input()));
  });

  it('treats January as part of the previous year', () => {
    assert.equal(recapYear(new Date('2027-01-10')), 2026);
    assert.equal(recapYear(new Date('2026-12-23')), 2026);
  });

  it('rejects invalid input', () => {
    assert.equal(createRecapSchema.safeParse({ role: 'pirate', dailyFocus: 'x', studyRating: 9, mood: 'meh' }).success, false);
  });
});
