import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { projectedWeightOn, type Projection } from '../../lib/calc/projection';
import type { TrendPoint } from '../../lib/calc/trend';
import { toDisplayWeight, weightUnit, type Units } from '../../lib/calc/units';
import { addDays, daysBetween, formatShortDate, msToIso, todayIso } from '../../lib/dates';
import { AXIS, ms, tickDate, yDomain } from './chartUtils';

interface Row {
  t: number;
  raw?: number;
  trend?: number;
  projected?: number;
}

function ActualTooltip({
  active,
  payload,
  unit,
}: {
  active?: boolean;
  payload?: { payload: Row }[];
  unit: string;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-control bg-card px-3 py-2 text-[13px] shadow-lift">
      <p className="font-semibold">{formatShortDate(msToIso(p.t), 0)}</p>
      {p.raw !== undefined && (
        <p>
          Logged: {p.raw.toFixed(1)} {unit}
        </p>
      )}
      {p.trend !== undefined && (
        <p className="text-blue-text">
          Trend: {p.trend.toFixed(1)} {unit}
        </p>
      )}
      {p.projected !== undefined && (
        <p className="text-text-2">
          Projected: {p.projected.toFixed(1)} {unit}
        </p>
      )}
    </div>
  );
}

/** Logged weigh-ins (dots), smoothed trend, the projection and the goal line. */
export function ActualChart({
  trend,
  projection,
  units,
}: {
  trend: TrendPoint[];
  projection: Projection;
  units: Units;
}) {
  const unit = weightUnit(units);
  const today = todayIso();
  const first = trend[0]?.date ?? projection.startDate;
  const start = first < projection.startDate ? first : projection.startDate;
  const end = addDays(today, 14);
  const byDate = new Map(trend.map((t) => [t.date, t]));

  const data: Row[] = [];
  for (let d = 0; d <= daysBetween(start, end); d++) {
    const date = addDays(start, d);
    const t = byDate.get(date);
    data.push({
      t: ms(date),
      raw: t?.rawKg !== undefined ? toDisplayWeight(t.rawKg, units) : undefined,
      trend: t ? Math.round(toDisplayWeight(t.trendKg, units) * 10) / 10 : undefined,
      projected:
        date >= projection.startDate
          ? Math.round(toDisplayWeight(projectedWeightOn(projection, date), units) * 10) / 10
          : undefined,
    });
  }
  const goal = toDisplayWeight(projection.targetKg, units);
  const vals = data
    .flatMap((r) => [r.raw, r.trend, r.projected])
    .filter((v): v is number => v !== undefined);
  const [lo, hi] = yDomain([...vals, goal], 1);

  return (
    <div className="h-72 w-full md:h-80">
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 16, right: 12, bottom: 0, left: -8 }}>
          <CartesianGrid vertical={false} stroke="var(--c-separator)" />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={[data[0].t, data[data.length - 1].t]}
            tickFormatter={tickDate}
            minTickGap={40}
            {...AXIS}
          />
          <YAxis domain={[lo, hi]} width={48} {...AXIS} />
          <Tooltip
            content={<ActualTooltip unit={unit} />}
            cursor={{ stroke: 'var(--c-separator)' }}
          />
          <Legend
            verticalAlign="top"
            height={28}
            iconSize={10}
            wrapperStyle={{ fontSize: 12, color: 'var(--c-text-2)' }}
          />
          <ReferenceLine y={goal} stroke="var(--c-green)" strokeDasharray="6 5" />
          <ReferenceLine
            x={ms(today)}
            stroke="var(--c-text-2)"
            strokeDasharray="2 3"
            label={{ value: 'Today', position: 'top', fill: 'var(--c-text-2)', fontSize: 12 }}
          />
          <Line
            name="Projected"
            type="monotone"
            dataKey="projected"
            stroke="var(--c-text-2)"
            strokeDasharray="5 4"
            strokeWidth={2}
            dot={false}
            connectNulls
            isAnimationActive={false}
          />
          <Scatter
            name="Logged"
            dataKey="raw"
            fill="var(--c-ring-kcal)"
            fillOpacity={0.55}
            shape="circle"
          />
          <Line
            name="Trend"
            type="monotone"
            dataKey="trend"
            stroke="var(--c-blue)"
            strokeWidth={3}
            dot={false}
            connectNulls
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
