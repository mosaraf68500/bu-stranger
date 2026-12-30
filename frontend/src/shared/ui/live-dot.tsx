import { cn } from '@/shared/lib/cn';

export function LiveDot({ className, active = true }: { className?: string; active?: boolean }) {
  return (
    <span className={cn('relative inline-flex size-2.5', className)}>
      {active && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
      <span className={cn('relative inline-flex size-2.5 rounded-full', active ? 'bg-emerald-400' : 'bg-white/30')} />
    </span>
  );
}
