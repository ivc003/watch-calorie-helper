import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cx } from './cx';

interface ChipProps {
  selected: boolean;
  onToggle: () => void;
  children: ReactNode;
  className?: string;
}

/** Toggleable pill. Uses aria-pressed so screen readers announce the state. */
export function Chip({ selected, onToggle, children, className }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={cx(
        'press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-[15px] font-medium',
        selected
          ? 'border-blue bg-blue text-white'
          : 'border-separator bg-card text-text hover:bg-fill',
        className,
      )}
    >
      {selected && <Check size={16} aria-hidden strokeWidth={3} />}
      {children}
    </button>
  );
}
