import { CalendarCheck, Flame } from 'lucide-react';
import { useProjection, useTargets } from '../../app/derived';
import { useStore } from '../../app/store';
import { Banner } from '../../components/Banner';
import { NumberField } from '../../components/NumberField';
import { SegmentedControl } from '../../components/SegmentedControl';
import { formatShortDate } from '../../lib/dates';
import { PACE_PCT, paceOptions, type GoalType, type Pace } from '../../lib/calc/targets';
import { formatWeight, fromDisplayWeight, toDisplayWeight, weightUnit } from '../../lib/calc/units';

const PACE_LABEL: Record<Pace, string> = {
  gentle: 'Gentle',
  standard: 'Standard',
  ambitious: 'Ambitious',
};

export function GoalStep() {
  const profile = useStore((s) => s.profile);
  const goal = useStore((s) => s.goal);
  const units = useStore((s) => s.units);
  const setGoal = useStore((s) => s.setGoal);
  const targets = useTargets();
  const projection = useProjection();

  const changeType = (type: GoalType) => {
    let targetKg = goal.targetKg;
    if (type === 'maintain') targetKg = profile.weightKg;
    if (type === 'lose' && targetKg >= profile.weightKg) targetKg = profile.weightKg * 0.9;
    if (type === 'gain' && targetKg <= profile.weightKg) targetKg = profile.weightKg * 1.06;
    const paces = paceOptions(type);
    const pace = paces.includes(goal.pace) ? goal.pace : 'standard';
    setGoal({ type, targetKg: Math.round(targetKg * 10) / 10, pace });
  };

  const blocked = targets.rails.filter((r) => r.severity === 'block');
  const notes = targets.rails.filter((r) => r.severity !== 'block');
  const weekly = Math.abs(targets.weeklyKg);
  const now = new Date().getFullYear();

  return (
    <div className="space-y-6">
      <SegmentedControl<GoalType>
        label="Goal"
        block
        value={goal.type}
        onChange={changeType}
        options={[
          { value: 'lose', label: 'Lose' },
          { value: 'maintain', label: 'Maintain' },
          { value: 'gain', label: 'Gain' },
        ]}
      />

      {goal.type !== 'maintain' && (
        <>
          <NumberField
            label="Target weight"
            suffix={weightUnit(units)}
            step={0.1}
            value={toDisplayWeight(goal.targetKg, units)}
            onChange={(v) => v !== undefined && setGoal({ targetKg: fromDisplayWeight(v, units) })}
            hint={`You weigh ${formatWeight(profile.weightKg, units)} now.`}
          />
          <div>
            <p className="mb-1.5 text-[15px] font-medium text-text-2">Pace</p>
            <SegmentedControl<Pace>
              label="Pace"
              block
              value={goal.pace}
              onChange={(pace) => setGoal({ pace })}
              options={paceOptions(goal.type).map((p) => ({
                value: p,
                label: PACE_LABEL[p],
              }))}
            />
            <p className="mt-2 text-[13px] text-text-2">
              {PACE_LABEL[goal.pace]} ={' '}
              {((PACE_PCT[goal.type][goal.pace] ?? 0.005) * 100).toFixed(2)}% of body weight per
              week, about {formatWeight(Math.abs(targets.requestedWeeklyKg), units)}.
            </p>
          </div>
        </>
      )}

      {blocked.map((r) => (
        <Banner key={r.id} tone="block">
          {r.message}
        </Banner>
      ))}

      {!blocked.length && (
        <div className="rounded-card bg-card p-5 shadow-card" aria-live="polite">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-kcal/15 text-kcal">
              <Flame size={20} aria-hidden />
            </span>
            <div>
              <p className="text-[13px] text-text-2">Daily target</p>
              <p className="tabular text-[22px] font-bold">{targets.kcal.toLocaleString()} kcal</p>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-green/15 text-green-text">
              <CalendarCheck size={20} aria-hidden />
            </span>
            <div>
              <p className="text-[13px] text-text-2">Projected goal date</p>
              <p className="text-[17px] font-semibold">
                {goal.type === 'maintain'
                  ? 'Holding steady from today'
                  : projection.goalDate
                    ? `${formatShortDate(projection.goalDate, now)} · ${Math.ceil(projection.goalWeek!)} weeks`
                    : 'More than 2 years away'}
              </p>
              {goal.type !== 'maintain' && weekly > 0 && (
                <p className="text-[13px] text-text-2">
                  Starting at about {formatWeight(weekly, units)} per week, easing off as you get
                  closer.
                </p>
              )}
            </div>
          </div>
          {projection.message && (
            <p className="mt-3 text-[15px] text-orange-text">{projection.message}</p>
          )}
        </div>
      )}

      {notes.map((r) => (
        <Banner key={r.id} tone={r.severity === 'adjust' ? 'warning' : 'info'}>
          {r.message}
        </Banner>
      ))}
    </div>
  );
}
