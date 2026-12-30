'use client';

import { useEffect, useRef } from 'react';
import { MicOff } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Avatar } from '@/shared/ui/avatar';

interface AudioOrbProps {
  stream: MediaStream | null;
  alias: string;
  label: string;
  muted?: boolean;
  className?: string;
}

/** Avatar with a halo that reacts to the stream's live audio level (no React re-renders). */
export function AudioOrb({ stream, alias, label, muted, className }: AudioOrbProps) {
  const haloRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const halo = haloRef.current;
    if (!stream || !halo || stream.getAudioTracks().length === 0) return;

    const ctx = new AudioContext();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.75;
    source.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let frame = 0;

    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (const v of data) sum += ((v - 128) / 128) ** 2;
      const level = Math.min(1, Math.sqrt(sum / data.length) * 4);
      halo.style.transform = `scale(${1 + level * 0.45})`;
      halo.style.opacity = String(0.25 + level * 0.75);
      frame = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      source.disconnect();
      void ctx.close();
    };
  }, [stream]);

  return (
    <div className={cn('flex flex-col items-center gap-4', className)}>
      <div className="relative grid size-36 place-items-center sm:size-44">
        <span
          ref={haloRef}
          className="absolute inset-0 rounded-full bg-brand opacity-25 blur-xl transition-[transform,opacity] duration-75"
        />
        <span className="absolute inset-2 rounded-full border border-white/10 bg-ink-900/80" />
        <Avatar alias={alias} className="relative size-20 rounded-full text-2xl sm:size-24" />
        {muted && (
          <span className="absolute bottom-3 right-3 grid size-9 place-items-center rounded-full border-2 border-ink-900 bg-red-500 text-white">
            <MicOff className="size-4" />
          </span>
        )}
      </div>
      <div className="text-center">
        <p className="font-semibold">{alias}</p>
        <p className="text-xs text-white/45">{label}</p>
      </div>
    </div>
  );
}
