'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Flag, SkipForward } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { formatDuration } from '@/shared/lib/format';
import { useNow } from '@/shared/lib/use-now';
import type { MatchedPayload } from '@/shared/types/contracts';
import { Avatar } from '@/shared/ui/avatar';
import { Button } from '@/shared/ui/button';
import { languageMeta, topicMeta } from '../config/options';

interface SessionHeaderProps {
  match: MatchedPayload;
  live: boolean;
  status?: ReactNode;
  onNext: () => void;
  onReport: () => void;
}

/** Partner identity, session timer and the Next / Report actions. Esc twice = next. */
export function SessionHeader({ match, live, status, onNext, onReport }: SessionHeaderProps) {
  const now = useNow(live);
  const [confirming, setConfirming] = useState(false);
  const topic = topicMeta(match.topic);

  const handleNext = () => {
    if (!live || confirming) {
      setConfirming(false);
      onNext();
    } else {
      setConfirming(true);
    }
  };

  useEffect(() => {
    if (!confirming) return;
    const id = setTimeout(() => setConfirming(false), 3_000);
    return () => clearTimeout(id);
  }, [confirming]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      e.preventDefault();
      handleNext();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <header className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3 sm:px-6">
      <Avatar alias={match.partner.alias} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{match.partner.alias}</p>
        <p className="flex items-center gap-2 truncate text-xs text-white/50">
          {status ?? (
            <>
              <span className={cn('size-1.5 rounded-full', live ? 'bg-emerald-400' : 'bg-white/30')} />
              {live ? formatDuration(now - match.startedAt) : 'Disconnected'}
            </>
          )}
          <span className="hidden sm:inline">· {languageMeta(match.language).native}</span>
          {match.topic !== 'any' && (
            <span className="hidden sm:inline">
              · {topic.emoji} {topic.label}
            </span>
          )}
        </p>
      </div>
      {live && (
        <Button variant="ghost" size="sm" onClick={onReport} aria-label="Report stranger">
          <Flag className="size-4" />
          <span className="hidden sm:inline">Report</span>
        </Button>
      )}
      <Button variant={confirming ? 'danger' : 'secondary'} size="sm" onClick={handleNext} className="min-w-[96px]">
        <SkipForward className="size-4" />
        {confirming ? 'Sure?' : 'Next'}
        <kbd className="ml-1 hidden rounded bg-white/10 px-1.5 text-[10px] font-medium text-white/60 sm:inline">Esc</kbd>
      </Button>
    </header>
  );
}
