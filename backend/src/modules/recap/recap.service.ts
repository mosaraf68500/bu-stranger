import { customAlphabet } from 'nanoid';
import { AppError } from '../../core/errors.js';
import type { RecapRepository } from './recap.repository.js';
import type { CreateRecapInput, Persona } from './recap.schema.js';

const newSlug = customAlphabet('23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ', 10);

const MOOD_BONUS: Record<CreateRecapInput['mood'], number> = {
  breakthrough: 12,
  growth: 10,
  grind: 9,
  peaceful: 7,
  rollercoaster: 6,
  tough: 8, // surviving a tough year deserves credit
};

/** Derives the shareable "persona" from the answers. Deterministic so a card never changes. */
export function derivePersona(input: CreateRecapInput): Persona {
  const { studyRating: study, sportsRating: sports, mood } = input;
  if (study >= 4 && sports >= 4) return 'all_rounder';
  if (mood === 'tough') return 'comeback_story';
  if (mood === 'breakthrough') return 'breakthrough_maker';
  if (study >= 4) return 'knowledge_hunter';
  if (sports >= 4) return 'field_warrior';
  if (mood === 'grind' || mood === 'growth') return 'silent_grinder';
  if (mood === 'peaceful') return 'peace_keeper';
  return 'explorer';
}

export function deriveScore(input: CreateRecapInput): number {
  const ratings = ((input.studyRating + input.sportsRating) / 10) * 55;
  const extras = (input.skill ? 10 : 0) + (input.highlight ? 6 : 0) + (input.nextGoal ? 5 : 0);
  return Math.max(42, Math.min(99, Math.round(20 + ratings + MOOD_BONUS[input.mood] + extras - 8)));
}

/** The year a recap is about: in January people still post about the year that just ended. */
export function recapYear(now = new Date()) {
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}

export class RecapService {
  constructor(private readonly repository: RecapRepository) {}

  create(input: CreateRecapInput) {
    return this.repository.create({
      ...input,
      slug: newSlug(),
      year: recapYear(),
      persona: derivePersona(input),
      score: deriveScore(input),
    });
  }

  async get(slug: string, { countView = false } = {}) {
    const recap = await this.repository.findBySlug(slug);
    if (!recap) throw AppError.notFound('Recap not found');
    if (countView) void this.repository.incrementViews(slug).catch(() => undefined);
    return recap;
  }

  stats() {
    const year = recapYear();
    return this.repository.countForYear(year).then((total) => ({ year, total }));
  }
}
