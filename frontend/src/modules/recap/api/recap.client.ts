import { browserApiUrl } from '@/shared/config/env';
import type { Recap, RecapInput } from './types';

export class RecapApiError extends Error {
  constructor(
    message: string,
    public readonly fields: { path: string; message: string }[] = [],
  ) {
    super(message);
  }
}

export async function createRecap(input: RecapInput): Promise<Recap> {
  let res: Response;
  try {
    res = await fetch(`${browserApiUrl()}/api/v1/recaps`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
  } catch {
    throw new RecapApiError('Could not reach the server. Check your connection and try again.');
  }

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new RecapApiError(json?.error?.message ?? 'Something went wrong.', json?.error?.fields);
  }
  return json.data as Recap;
}
