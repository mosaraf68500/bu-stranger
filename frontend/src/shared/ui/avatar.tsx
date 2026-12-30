import { cn } from '@/shared/lib/cn';
import { hueFromString, initials } from '@/shared/lib/format';

export function Avatar({ alias, className }: { alias: string; className?: string }) {
  const hue = hueFromString(alias);
  return (
    <span
      className={cn('grid size-10 shrink-0 place-items-center rounded-2xl text-sm font-bold text-white', className)}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 85% 62%), hsl(${(hue + 60) % 360} 80% 52%))` }}
      aria-hidden
    >
      {initials(alias)}
    </span>
  );
}
