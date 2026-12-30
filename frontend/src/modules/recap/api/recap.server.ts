import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { serverApiUrl } from '@/shared/config/env';
import type { Recap } from './types';

const ID_PATTERN = /^[A-Za-z0-9_-]{8,16}$/;

/** Recaps are immutable once created, so they are cached aggressively. */
export async function getRecap(id: string): Promise<Recap | null> {
  'use cache';
  cacheLife('days');
  cacheTag(`recap:${id}`);

  if (!ID_PATTERN.test(id)) return null;
  const res = await fetch(`${serverApiUrl}/api/v1/recaps/${encodeURIComponent(id)}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Recap API responded ${res.status}`);
  const json = (await res.json()) as { data: Recap };
  return json.data;
}
