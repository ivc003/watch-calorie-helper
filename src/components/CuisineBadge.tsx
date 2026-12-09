import { CUISINE_COLOR, CUISINE_LABEL } from '../data/labels';
import type { Cuisine } from '../data/types';
import { cx } from './cx';

/** Colored cuisine pill (photo-free stand-in for a dish image). */
export function CuisineBadge({ cuisine, className }: { cuisine: Cuisine; className?: string }) {
  const color = CUISINE_COLOR[cuisine];
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-text',
        className,
      )}
      style={{ background: `${color}24` }}
    >
      <span className="size-1.5 rounded-full" style={{ background: color }} aria-hidden />
      {CUISINE_LABEL[cuisine]}
    </span>
  );
}
