import { z } from 'zod';

const csv = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5050),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  CORS_ORIGINS: z.string().default('http://localhost:3030').transform(csv),
  MONGODB_URI: z
    .string()
    .optional()
    .transform((v) => (v ? v : undefined)),
  MONGODB_DB: z.string().default('bu_stranger'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  STUN_URLS: z.string().default('stun:stun.l.google.com:19302').transform(csv),
  TURN_URL: z.string().optional().transform((v) => (v ? v : undefined)),
  TURN_USERNAME: z.string().optional(),
  TURN_CREDENTIAL: z.string().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', z.treeifyError(parsed.error));
  process.exit(1);
}

if (parsed.data.NODE_ENV === 'production' && !parsed.data.MONGODB_URI) {
  console.error('MONGODB_URI is required in production.');
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === 'production';
