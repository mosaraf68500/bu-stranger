import { cn } from '@/shared/lib/cn';

export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn('relative grid size-9 place-items-center rounded-xl bg-brand shadow-lg shadow-amber-500/20', className)}>
      <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden>
        <path
          d="M4 6.5A3.5 3.5 0 0 1 7.5 3h9A3.5 3.5 0 0 1 20 6.5v6a3.5 3.5 0 0 1-3.5 3.5H11l-4.2 3.6c-.6.5-1.5.1-1.5-.7V16A3.5 3.5 0 0 1 4 12.5v-6Z"
          fill="#002147"
        />
        <circle cx="9.5" cy="9.5" r="1.3" fill="#ffb606" />
        <circle cx="14.5" cy="9.5" r="1.3" fill="#ffb606" />
      </svg>
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="text-[17px] font-extrabold tracking-tight">
        BU<span className="text-brand">Stranger</span>
      </span>
    </span>
  );
}
