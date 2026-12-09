import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { addDays, weekdayShort } from '../../lib/dates';
import { dayTotals, totalStatus, type RecipeIndex } from '../../lib/planner/plan';
import type { WeekPlan } from '../../lib/planner/types';
import { AXIS } from './chartUtils';

const FILL = { good: 'var(--c-green)', near: 'var(--c-orange)', off: 'var(--c-red)' } as const;

export function weeklyRows(plan: WeekPlan, index: RecipeIndex, target: number) {
  return plan.days.map((d, i) => {
    const kcal = Math.round(dayTotals(d, index).kcal);
    return {
      day: weekdayShort(addDays(plan.startDate, i)),
      kcal,
      status: totalStatus(kcal, target),
    };
  });
}

/** Planned daily calories for the week vs the target line. */
export function WeeklyBars({
  plan,
  index,
  target,
}: {
  plan: WeekPlan;
  index: RecipeIndex;
  target: number;
}) {
  const rows = weeklyRows(plan, index, target);
  const max = Math.max(target, ...rows.map((r) => r.kcal));
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer>
        <BarChart data={rows} margin={{ top: 16, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid vertical={false} stroke="var(--c-separator)" />
          <XAxis dataKey="day" {...AXIS} />
          <YAxis domain={[0, Math.ceil((max * 1.1) / 100) * 100]} width={48} {...AXIS} />
          <Tooltip
            cursor={{ fill: 'var(--c-fill)' }}
            formatter={(v) => [`${Number(v).toLocaleString()} kcal`, 'Planned']}
            contentStyle={{
              background: 'var(--c-card)',
              border: 'none',
              borderRadius: 12,
              boxShadow: 'var(--shadow-lift)',
              fontSize: 13,
            }}
          />
          <ReferenceLine
            y={target}
            stroke="var(--c-ring-kcal)"
            strokeDasharray="6 4"
            label={{
              value: `Target ${target.toLocaleString()}`,
              position: 'insideTopRight',
              fill: 'var(--c-text-2)',
              fontSize: 12,
            }}
          />
          <Bar dataKey="kcal" radius={[8, 8, 0, 0]} maxBarSize={44}>
            {rows.map((r) => (
              <Cell key={r.day} fill={FILL[r.status]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
