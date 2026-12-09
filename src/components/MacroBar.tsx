interface Props {
  label: string;
  value: number;
  target: number;
  color: string;
  unit?: string;
}

/** Planned vs target for one macro. */
export function MacroBar({ label, value, target, color, unit = 'g' }: Props) {
  const pct = target > 0 ? (value / target) * 100 : 0;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[15px]">
        <span className="font-medium">{label}</span>
        <span className="tabular text-text-2">
          <span className="font-semibold text-text">{Math.round(value)}</span> /{' '}
          {Math.round(target)} {unit}
        </span>
      </div>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-fill"
        role="meter"
        aria-label={`${label}: ${Math.round(value)} of ${Math.round(target)} ${unit}`}
        aria-valuemin={0}
        aria-valuemax={Math.round(target)}
        aria-valuenow={Math.round(value)}
      >
        <div
          className="h-full rounded-full transition-[width] duration-700 ease-out"
          style={{ width: `${Math.min(100, pct)}%`, background: color }}
        />
      </div>
    </div>
  );
}
