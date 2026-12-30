import { Schema, model, type InferSchemaType } from 'mongoose';

const reportSchema = new Schema(
  {
    sessionId: { type: String, required: true, index: true },
    reason: { type: String, required: true },
    note: { type: String },
    mode: { type: String, required: true },
    language: { type: String, required: true },
    /** Hashed so raw IPs are never stored. */
    reporterHash: { type: String, required: true },
    reportedHash: { type: String, required: true, index: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

reportSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

export type ReportDocument = InferSchemaType<typeof reportSchema>;
export const ReportModel = model('Report', reportSchema);
