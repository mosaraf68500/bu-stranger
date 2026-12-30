import type { CreateRecapInput, Persona } from './recap.schema.js';
import { RecapModel } from './recap.model.js';

export interface RecapRecord extends CreateRecapInput {
  slug: string;
  year: number;
  persona: Persona;
  score: number;
  views: number;
  createdAt: string;
}

export type NewRecap = Omit<RecapRecord, 'views' | 'createdAt'>;

export interface RecapRepository {
  create(recap: NewRecap): Promise<RecapRecord>;
  findBySlug(slug: string): Promise<RecapRecord | null>;
  incrementViews(slug: string): Promise<void>;
  countForYear(year: number): Promise<number>;
}

type RecapDoc = NewRecap & { views?: number; createdAt?: Date };

const toRecord = (doc: RecapDoc): RecapRecord => ({
  slug: doc.slug,
  year: doc.year,
  name: doc.name,
  role: doc.role,
  dailyFocus: doc.dailyFocus,
  skill: doc.skill,
  studyRating: doc.studyRating,
  sportsRating: doc.sportsRating,
  highlight: doc.highlight,
  mood: doc.mood,
  nextGoal: doc.nextGoal,
  headline: doc.headline ?? '',
  theme: doc.theme,
  language: doc.language,
  persona: doc.persona,
  score: doc.score,
  views: doc.views ?? 0,
  createdAt: (doc.createdAt ?? new Date()).toISOString(),
});

export class MongoRecapRepository implements RecapRepository {
  async create(recap: NewRecap) {
    const doc = await RecapModel.create(recap);
    return toRecord(doc.toObject() as RecapDoc);
  }

  async findBySlug(slug: string) {
    const doc = await RecapModel.findOne({ slug }).lean<RecapDoc>();
    return doc ? toRecord(doc) : null;
  }

  async incrementViews(slug: string) {
    await RecapModel.updateOne({ slug }, { $inc: { views: 1 } });
  }

  countForYear(year: number) {
    return RecapModel.countDocuments({ year });
  }
}

/** Development fallback when MongoDB is not available. */
export class InMemoryRecapRepository implements RecapRepository {
  private readonly items = new Map<string, RecapRecord>();

  async create(recap: NewRecap) {
    const record: RecapRecord = { ...recap, views: 0, createdAt: new Date().toISOString() };
    this.items.set(record.slug, record);
    return record;
  }

  async findBySlug(slug: string) {
    return this.items.get(slug) ?? null;
  }

  async incrementViews(slug: string) {
    const item = this.items.get(slug);
    if (item) item.views += 1;
  }

  async countForYear(year: number) {
    return [...this.items.values()].filter((r) => r.year === year).length;
  }
}
