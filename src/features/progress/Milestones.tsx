import { Check, Flag, Target } from 'lucide-react';
import { cx } from '../../components/cx';
import type { Milestone } from '../../lib/calc/projection';
import { kgToLb, type Units } from '../../lib/calc/units';
import { formatShortDate } from '../../lib/dates';

export function milestoneTitle(m: Milestone, units: Units): string {
  if (m.kind === 'goal') return 'Goal weight';
  if (m.kind === 'percent') return `${m.pct}% of the way`;
  const v = units === 'imperial' ? Math.round(kgToLb(Math.abs(m.deltaKg))) : Math.abs(m.deltaKg);
  const sign = m.deltaKg < 0 ? '−' : '+';
  return `${sign}${units === 'imperial' ? v : v.toFixed(1)} ${units === 'imperial' ? 'lb' : 'kg'}`;
}

/** Cards like "−5 lb by Jan 12". `reachedKg` marks milestones the trend has already passed. */
export function Milestones({
  milestones,
  units,
  reached,
}: {
  milestones: Milestone[];
  units: Units;
  reached: (m: Milestone) => boolean;
}) {
  const year = new Date().getFullYear();
  if (!milestones.length)
    return <p className="text-text-2">No milestones on a maintenance goal: just hold steady.</p>;
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {milestones.map((m) => {
        const done = reached(m);
        const Icon = done ? Check : m.kind === 'goal' ? Flag : Target;
        return (
          <li
            key={`${m.kind}-${m.weightKg}`}
            className={cx(
              'rounded-control border p-3',
              done ? 'border-green/40 bg-green/10' : 'border-separator bg-card',
            )}
          >
            <span
              className={cx(
                'mb-2 flex size-8 items-center justify-center rounded-full',
                done
                  ? 'bg-green text-white'
                  : m.kind === 'goal'
                    ? 'bg-green/15 text-green-text'
                    : 'bg-blue/10 text-blue-text',
              )}
              aria-hidden
            >
              <Icon size={16} />
            </span>
            <p className="font-semibold">{milestoneTitle(m, units)}</p>
            <p className="text-[13px] text-text-2">
              {done ? 'Reached' : `by ${formatShortDate(m.date, year)}`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
