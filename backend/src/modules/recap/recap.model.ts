import { Schema, model } from 'mongoose';
import { CARD_LANGUAGES, MOODS, PERSONAS, ROLES, THEMES } from './recap.schema.js';

const recapSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    year: { type: Number, required: true, index: true },
    name: { type: String, default: '' },
    role: { type: String, enum: ROLES, required: true },
    dailyFocus: { type: String, required: true },
    skill: { type: String, default: '' },
    studyRating: { type: Number, min: 1, max: 5, required: true },
    sportsRating: { type: Number, min: 1, max: 5, required: true },
    highlight: { type: String, default: '' },
    mood: { type: String, enum: MOODS, required: true },
    nextGoal: { type: String, default: '' },
    headline: { type: String, default: '' },
    theme: { type: String, enum: THEMES, required: true },
    language: { type: String, enum: CARD_LANGUAGES, required: true },
    persona: { type: String, enum: PERSONAS, required: true },
    score: { type: Number, required: true },
    views: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const RecapModel = model('Recap', recapSchema);
