import { z } from 'zod';

export const ROLES = ['student', 'job', 'business', 'freelancer', 'creator', 'other'] as const;
export const MOODS = ['grind', 'peaceful', 'rollercoaster', 'growth', 'tough', 'breakthrough'] as const;
export const THEMES = ['aurora', 'sunset', 'midnight', 'mint'] as const;
export const CARD_LANGUAGES = ['bn', 'en'] as const;

export const PERSONAS = [
  'all_rounder',
  'knowledge_hunter',
  'field_warrior',
  'silent_grinder',
  'breakthrough_maker',
  'comeback_story',
  'peace_keeper',
  'explorer',
] as const;
export type Persona = (typeof PERSONAS)[number];

const text = (max: number) => z.string().trim().max(max);

export const createRecapSchema = z.object({
  name: text(40).optional().default(''),
  role: z.enum(ROLES),
  dailyFocus: text(60).min(2, 'Tell us what kept you busy'),
  skill: text(40).optional().default(''),
  studyRating: z.coerce.number().int().min(1).max(5),
  sportsRating: z.coerce.number().int().min(1).max(5),
  highlight: text(90).optional().default(''),
  mood: z.enum(MOODS),
  nextGoal: text(60).optional().default(''),
  /** Optional custom headline for the poster-style card. */
  headline: text(70).optional().default(''),
  theme: z.enum(THEMES).default('aurora'),
  language: z.enum(CARD_LANGUAGES).default('en'),
});

export type CreateRecapInput = z.infer<typeof createRecapSchema>;

export const recapIdSchema = z.string().regex(/^[A-Za-z0-9_-]{8,16}$/);
