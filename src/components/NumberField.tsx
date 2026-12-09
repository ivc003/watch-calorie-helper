import { useId, useState } from 'react';
import { cx } from './cx';

interface Props {
  label: string;
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  suffix?: string;
  min?: number;
  max?: number;
  step?: number;
  hint?: string;
  error?: string;
  className?: string;
  hideLabel?: boolean;
}

/** Numeric input that keeps the user's in-progress text (e.g. "5.") while typing. */
export function NumberField({
  label,
  value,
  onChange,
  suffix,
  min,
  max,
  step = 1,
  hint,
  error,
  className,
  hideLabel,
}: Props) {
  const id = useId();
  const [text, setText] = useState(value === undefined ? '' : String(value));
  const [synced, setSynced] = useState(value);

  // Sync when the value changes from outside (e.g. unit toggle), without clobbering "5." mid-typing.
  if (synced !== value) {
    setSynced(value);
    const parsed = text === '' ? undefined : Number(text);
    if (parsed !== value) setText(value === undefined ? '' : String(value));
  }

  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={cx('mb-1.5 block text-[15px] font-medium text-text-2', hideLabel && 'sr-only')}
      >
        {label}
      </label>
      <div
        className={cx(
          'flex min-h-12 items-center rounded-control border bg-card px-4 focus-within:border-blue',
          error ? 'border-red' : 'border-separator',
        )}
      >
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step={step}
          value={text}
          aria-invalid={!!error}
          aria-describedby={error || hint ? `${id}-msg` : undefined}
          onChange={(e) => {
            setText(e.target.value);
            const n = e.target.value === '' ? undefined : Number(e.target.value);
            onChange(n === undefined || Number.isNaN(n) ? undefined : n);
          }}
          className="tabular w-full min-w-0 bg-transparent text-[17px] outline-none"
        />
        {suffix && <span className="ml-2 text-text-2">{suffix}</span>}
      </div>
      {(error || hint) && (
        <p
          id={`${id}-msg`}
          className={cx('mt-1.5 text-[13px]', error ? 'text-red-text' : 'text-text-2')}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
