import type { ReactNode } from 'react';
import { cx } from './cx';

interface Props {
  selected: boolean;
  onSelect: () => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  role?: 'radio' | 'checkbox';
}

/** Large tappable option used by onboarding and the quiz. */
export function ChoiceCard({
  selected,
  onSelect,
  title,
  description,
  icon,
  role = 'radio',
}: Props) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      onClick={onSelect}
      className={cx(
        'press flex w-full items-start gap-3 rounded-card border-2 bg-card p-4 text-left',
        selected
          ? 'border-blue shadow-card'
          : 'border-transparent shadow-card hover:border-separator',
      )}
    >
      {icon && (
        <span
          className={cx(
            'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full',
            selected ? 'bg-blue text-white' : 'bg-fill text-text-2',
          )}
          aria-hidden
        >
          {icon}
        </span>
      )}
      <span className="min-w-0">
        <span className="block font-semibold">{title}</span>
        {description && <span className="mt-0.5 block text-[15px] text-text-2">{description}</span>}
      </span>
    </button>
  );
}
