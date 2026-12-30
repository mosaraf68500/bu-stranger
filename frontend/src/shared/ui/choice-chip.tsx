import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

interface ChoiceChipProps {
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}

export function ChoiceChip({ selected, onSelect, children, className, disabled }: ChoiceChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-all duration-200 disabled:opacity-40',
        selected
          ? 'border-transparent bg-white text-ink-900 shadow-lg shadow-white/10'
          : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-white/25 hover:text-white',
        className,
      )}
    >
      {children}
    </button>
  );
}
