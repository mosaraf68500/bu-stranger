'use client';

import { useEffect, useState } from 'react';

/**
 * Current timestamp, refreshed on an interval while `active`.
 * Starts at 0 so prerendered HTML is deterministic; the first tick happens right after mount.
 */
export function useNow(active = true, intervalMs = 1_000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [active, intervalMs]);
  return now;
}
