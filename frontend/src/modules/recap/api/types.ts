import type { CardLanguage, Mood, Persona, Role, Theme } from '../config/options';

export interface RecapInput {
  name: string;
  role: Role;
  dailyFocus: string;
  skill: string;
  studyRating: number;
  sportsRating: number;
  highlight: string;
  mood: Mood;
  nextGoal: string;
  headline: string;
  theme: Theme;
  language: CardLanguage;
}

export interface Recap extends RecapInput {
  slug: string;
  year: number;
  persona: Persona;
  score: number;
  views: number;
  createdAt: string;
}

export type CardFormat = 'story' | 'og';

export const CARD_SIZES: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1350 },
  og: { width: 1200, height: 630 },
};
