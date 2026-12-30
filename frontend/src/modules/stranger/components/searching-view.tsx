'use client';

import { X } from 'lucide-react';
import { formatDuration } from '@/shared/lib/format';
import { useNow } from '@/shared/lib/use-now';
import type { QueuePreferences } from '@/shared/types/contracts';
import { Button } from '@/shared/ui/button';
import { languageMeta, topicMeta } from '../config/options';

const TIPS = [
  'Tip: say hi first, strangers love that.',
  'Never share your phone number, address or passwords.',
  'Not vibing? Hit “Next” to meet someone new.',
  'Report anyone who makes you uncomfortable.',
];

export function SearchingView({ prefs, since, onCancel }: { prefs: QueuePreferences; since: number; onCancel: () => void }) {
  const now = useNow();
  const elapsed = now - since;
  const topic = topicMeta(prefs.topic);
  const tip = TIPS[Math.floor(elapsed / 6000) % TIPS.length];

  return (
    <div className="flex h-full min-h-[520px] flex-col items-center justify-center px-6 text-center">
      <div className="relative grid size-48 place-items-center">
        {[0, 0.8, 1.6].map((delay) => (
          <span
            key={delay}
            className="absolute inset-0 rounded-full border border-brand-400/50 animate-radar"
            style={{ animationDelay: `${delay}s` }}
          />
        ))}
        <span className="relative grid size-24 place-items-center rounded-full bg-brand text-4xl shadow-2xl shadow-amber-500/30">
          <span aria-hidden>{topic.emoji}</span>
        </span>
      </div>

      <h2 className="mt-10 text-2xl font-extrabold tracking-tight" aria-live="polite">
        Finding a {languageMeta(prefs.language).label} stranger…
      </h2>
      <p className="mt-2 text-sm text-white/55">
        {prefs.topic === 'any' ? 'Any topic' : `${topic.label} first, anyone after a few seconds`} ·{' '}
        <span className="tabular-nums">{formatDuration(elapsed)}</span>
      </p>
      <p className="mt-8 max-w-sm rounded-2xl glass px-4 py-3 text-xs text-white/55">{tip}</p>

      <Button variant="secondary" className="mt-8" onClick={onCancel}>
        <X className="size-4" /> Cancel
      </Button>
    </div>
  );
}
