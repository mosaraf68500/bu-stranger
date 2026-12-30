const trimSlash = (url: string) => url.replace(/\/+$/, '');

export const publicEnv = {
  apiUrl: trimSlash(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5050'),
  siteUrl: trimSlash(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3030'),
  /** Set only by `npm run dev:lan`: the API port to use when the dev server is opened directly. */
  devApiPort: process.env.NEXT_PUBLIC_DEV_API_PORT || '',
} as const;

/**
 * API base URL for browser requests (REST + Socket.IO).
 *
 * In `dev:lan` the public URL is the HTTPS proxy (self-signed cert). If the page itself was opened
 * on another origin, e.g. http://localhost:3030, the browser has never accepted that cert and every
 * socket/fetch call would fail silently, so talk to the API port on the page's own host instead.
 */
export function browserApiUrl(): string {
  if (typeof window === 'undefined' || !publicEnv.devApiPort) return publicEnv.apiUrl;
  const { host, hostname, protocol } = window.location;
  if (new URL(publicEnv.apiUrl).host === host || protocol !== 'http:') return publicEnv.apiUrl;
  return `http://${hostname}:${publicEnv.devApiPort}`;
}

/** API base URL for server-side fetches (can differ from the public one inside Docker). */
export const serverApiUrl = trimSlash(process.env.API_URL_INTERNAL || publicEnv.apiUrl);

export const siteHost = new URL(publicEnv.siteUrl).host;
