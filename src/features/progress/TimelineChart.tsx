import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PHASE_INFO, type Projection } from '../../lib/calc/projection';
import { toDisplayWeight, weightUnit, type Units } from '../../lib/calc/units';
import { formatShortDate, msToIso, todayIso } from '../../lib/dates';
import { AXIS, ms, PHASE_FILL, tickDate, yDomain } from './chartUtils';

interface Row {
  t: number;
  w: number;
  kcal: number;
}

function TimelineTooltip({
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
      <p>
        Projected:{' '}
        <span className="tabular font-semibold">
          {p.w.toFixed(1)} {unit}
        </span>
      </p>
      <p className="text-text-2">Target: {p.kcal.toLocaleString()} kcal/day</p>
    </div>
  );
}

/** Projected weight curve with phase bands, goal line, milestone dots and a today marker. */
export function TimelineChart({ projection, units }: { projection: Projection; units: Units }) {
  const unit = weightUnit(units);
  const data: Row[] = projection.points.map((p) => ({
    t: ms(p.date),
    w: toDisplayWeight(p.weightKg, units),
    kcal: p.kcal,
  }));
  const goal = toDisplayWeight(projection.targetKg, units);
  const today = ms(todayIso());
  const [lo, hi] = yDomain([...data.map((d) => d.w), goal]);
  const x0 = data[0].t;
  const x1 = data[data.length - 1].t;

  return (
    <div className="h-72 w-full md:h-80">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 16, right: 12, bottom: 0, left: -8 }}>
          <CartesianGrid vertical={false} stroke="var(--c-separator)" />
          {projection.phases.map((ph) => (
            <ReferenceArea
              key={ph.id}
              x1={ms(ph.startDate)}
              x2={ms(ph.endDate)}
              fill={PHASE_FILL[ph.id]}
              fillOpacity={0.08}
              ifOverflow="hidden"
            />
          ))}
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={[x0, x1]}
            tickFormatter={tickDate}
            minTickGap={40}
            {...AXIS}
          />
          <YAxis domain={[lo, hi]} width={48} tickFormatter={(v: number) => `${v}`} {...AXIS} />
          <Tooltip
            content={<TimelineTooltip unit={unit} />}
            cursor={{ stroke: 'var(--c-separator)' }}
          />
          <ReferenceLine
            y={goal}
            stroke="var(--c-green)"
            strokeDasharray="6 5"
            label={{
              value: `Goal ${goal} ${unit}`,
              position: 'insideBottomRight',
              fill: 'var(--c-green-text)',
              fontSize: 12,
            }}
          />
          {today >= x0 && today <= x1 && (
            <ReferenceLine
              x={today}
              stroke="var(--c-text-2)"
              strokeDasharray="2 3"
              label={{ value: 'Today', position: 'insideTopRight', fill: 'var(--c-text-2)', fontSize: 12 }}
            />
          )}
          <Line
            type="monotone"
            dataKey="w"
            stroke="var(--c-blue)"
            strokeWidth={3}
            dot={false}
            activeDot={{ r: 5 }}
            isAnimationActive
            animationDuration={700}
          />
          {projection.milestones
            .filter((m) => m.kind !== 'step')
            .map((m) => (
              <ReferenceDot
                key={`${m.kind}-${m.weightKg}`}
                x={ms(m.date)}
                y={toDisplayWeight(m.weightKg, units)}
                r={m.kind === 'goal' ? 7 : 5}
                fill={m.kind === 'goal' ? 'var(--c-green)' : 'var(--c-card)'}
                stroke={m.kind === 'goal' ? 'var(--c-card)' : 'var(--c-blue)'}
                strokeWidth={2.5}
              />
            ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PhaseLegend({ projection }: { projection: Projection }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[13px]">
      {projection.phases.map((p) => (
        <li key={p.id} className="flex items-center gap-1.5" title={PHASE_INFO[p.id].description}>
          <span
            className="size-2.5 rounded-sm"
            style={{ background: PHASE_FILL[p.id] }}
            aria-hidden
          />
          <span className="font-medium">{PHASE_INFO[p.id].label}</span>
          <span className="text-text-2">
            {formatShortDate(p.startDate)}–{formatShortDate(p.endDate)}
          </span>
        </li>
      ))}
    </ul>
  );
}
