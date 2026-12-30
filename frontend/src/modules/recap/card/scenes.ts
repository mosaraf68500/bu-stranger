import type { Recap } from '../api/types';

/** File names (without .svg) in assets/illustrations: Microsoft Fluent Emoji, MIT licensed. */
export type Illustration =
  | 'person_facepalming'
  | 'person_in_lotus_position'
  | 'person_climbing'
  | 'person_cartwheeling'
  | 'person_raising_hand'
  | 'person_running'
  | 'technologist'
  | 'student'
  | 'office_worker'
  | 'artist'
  | 'raising_hands'
  | 'trophy'
  | 'party_popper'
  | 'confetti_ball'
  | 'roller_coaster'
  | 'seedling'
  | 'cloud_with_rain'
  | 'chart_increasing'
  | 'hot_beverage'
  | 'fire'
  | 'crescent_moon'
  | 'sparkles'
  | 'rocket'
  | 'glowing_star'
  | 'books'
  | 'sports_medal'
  | 'rainbow'
  | 'herb'
  | 'light_bulb'
  | 'flexed_biceps'
  | 'soccer_ball';

export interface Scene {
  /** The person in the middle of the card. */
  hero: Illustration;
  /** Objects floating around the person. */
  props: Illustration[];
}

const WORKER_BY_ROLE: Record<Recap['role'], Illustration> = {
  student: 'student',
  job: 'office_worker',
  business: 'office_worker',
  freelancer: 'technologist',
  creator: 'artist',
  other: 'technologist',
};

/**
 * Picks the illustration that matches how the year felt: a tough year shows someone with
 * their head in their hand, a breakthrough shows a celebration, and so on.
 */
export function sceneFor(recap: Recap): Scene {
  switch (recap.mood) {
    case 'tough':
      return { hero: 'person_facepalming', props: ['cloud_with_rain', 'seedling', 'flexed_biceps'] };
    case 'breakthrough':
      return { hero: 'person_raising_hand', props: ['trophy', 'party_popper', 'confetti_ball'] };
    case 'peaceful':
      return { hero: 'person_in_lotus_position', props: ['crescent_moon', 'herb', 'sparkles'] };
    case 'rollercoaster':
      return { hero: 'person_cartwheeling', props: ['roller_coaster', 'rainbow', 'cloud_with_rain'] };
    default:
      break;
  }

  // grind / growth: let the strongest part of the year pick the person
  if (recap.persona === 'all_rounder') return { hero: 'person_raising_hand', props: ['sports_medal', 'books', 'glowing_star'] };
  if (recap.persona === 'field_warrior') return { hero: 'person_running', props: ['sports_medal', 'soccer_ball', 'fire'] };
  if (recap.persona === 'knowledge_hunter') return { hero: 'student', props: ['books', 'light_bulb', 'sparkles'] };

  if (recap.mood === 'growth') return { hero: 'person_climbing', props: ['seedling', 'chart_increasing', 'sparkles'] };
  return { hero: WORKER_BY_ROLE[recap.role], props: ['hot_beverage', 'fire', 'light_bulb'] };
}
