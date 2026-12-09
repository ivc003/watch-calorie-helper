import { useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { useProjection, useTargets } from '../../app/derived';
import { useStore } from '../../app/store';
import { Banner } from '../../components/Banner';
import { Button } from '../../components/Button';
import { Card, SectionTitle } from '../../components/Card';
import { PageHeader } from '../../components/PageHeader';
import { Sheet } from '../../components/Sheet';
import { cx } from '../../components/cx';
import { useRecipes } from '../../data/useRecipes';
import { projectedWeightOn } from '../../lib/calc/projection';
import { computeTargets } from '../../lib/calc/targets';
import {
  progressStatus,
  STATUS_LABEL,
  trendSeries,
  type ProgressStatus,
} from '../../lib/calc/trend';
import { formatWeight } from '../../lib/calc/units';
import { formatShortDate, todayIso } from '../../lib/dates';
import { balancePortions } from '../../lib/planner/generate';
import { ActualChart } from './ActualChart';
import { Milestones } from './Milestones';
import { PhaseLegend, TimelineChart } from './TimelineChart';
import { WeeklyBars, weeklyRows } from './WeeklyBars';
import { WeightLog } from './WeightLog';

const PILL: Record<ProgressStatus, string> = {
  ahead: 'bg-green/15 text-green-text',
  onTrack: 'bg-blue/10 text-blue-text',
  behind: 'bg-orange/15 text-orange-text',
};

export function ProgressPage() {
  const projection = useProjection();
  const targets = useTargets();
  const units = useStore((s) => s.units);
  const goal = useStore((s) => s.goal);
  const profile = useStore((s) => s.profile);
  const weights = useStore((s) => s.weights);
  const plan = useStore((s) => s.plan);
  const planEdited = useStore((s) => s.planEdited);
  const replan = useStore((s) => s.replan);
  const setPlan = useStore((s) => s.setPlan);
  const recipes = useRecipes();
  const [confirm, setConfirm] = useState(false);

  const trend = useMemo(() => trendSeries(weights), [weights]);
  const latest = trend.at(-1);
  const status =
    latest && latest.date >= projection.startDate
      ? progressStatus(latest.trendKg, projectedWeightOn(projection, latest.date), goal.type)
      : undefined;
  const year = new Date().getFullYear();

  const reached = (kg: number) => {
    if (!latest) return false;
    return goal.type === 'gain' ? latest.trendKg >= kg : latest.trendKg <= kg;
  };

  const doReplan = () => {
    if (!latest) return;
    const kg = Math.round(latest.trendKg * 10) / 10;
    replan(kg, todayIso());
    const next = computeTargets({ ...profile, weightKg: kg }, goal);
    if (plan && recipes.status === 'ready') {
      setPlan(balancePortions({ ...plan, targetKcal: next.kcal }, recipes.lib.recipes), planEdited);
    }
    setConfirm(false);
  };

  const lostKg = latest ? projection.startKg - latest.trendKg : 0;

  return (
    <>
      <PageHeader
        title="Progress"
        subtitle={`${formatWeight(projection.startKg, units)} → ${formatWeight(projection.targetKg, units)} · started ${formatShortDate(projection.startDate, year)}`}
      />

      <div className="space-y-5">
        <Card>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <SectionTitle className="mb-0">Your transformation timeline</SectionTitle>
            {projection.goalDate && goal.type !== 'maintain' && (
              <p className="text-[15px]">
                Goal by{' '}
                <span className="font-semibold text-green-text">
                  {formatShortDate(projection.goalDate, year)}
                </span>
              </p>
            )}
          </div>
          <div className="mt-3">
            <TimelineChart projection={projection} units={units} />
          </div>
          <PhaseLegend projection={projection} />
          <p className="mt-3 text-[13px] text-text-2">
            Summary: at {targets.kcal.toLocaleString()} kcal a day, weight goes from{' '}
            {formatWeight(projection.startKg, units)} to {formatWeight(projection.targetKg, units)}
            {projection.goalWeek !== undefined
              ? ` in about ${Math.ceil(projection.goalWeek)} weeks`
              : ''}
            . The curve flattens because a lighter body burns less, so the same intake makes a
            smaller deficit. After the goal, maintenance is about{' '}
            {projection.maintenanceKcal.toLocaleString()} kcal a day.
          </p>
          {projection.message && (
            <Banner tone="warning" className="mt-3">
              {projection.message}
            </Banner>
          )}
        </Card>

        <Card>
          <SectionTitle>Milestones</SectionTitle>
          <Milestones
            milestones={projection.milestones}
            units={units}
            reached={(m) => reached(m.weightKg)}
          />
        </Card>

        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <SectionTitle className="mb-0">Actual vs projected</SectionTitle>
              {status && (
                <span
                  className={cx('rounded-full px-3 py-1 text-[13px] font-semibold', PILL[status])}
                >
                  {STATUS_LABEL[status]}
                </span>
              )}
            </div>
            {trend.length ? (
              <>
                <div className="mt-3">
                  <ActualChart trend={trend} projection={projection} units={units} />
                </div>
                <p className="mt-3 text-[13px] text-text-2">
                  Summary: {weights.length} weigh-ins. Trend weight is{' '}
                  {formatWeight(latest!.trendKg, units)}
                  {latest!.date >= projection.startDate &&
                    ` vs ${formatWeight(projectedWeightOn(projection, latest!.date), units)} projected`}
                  {lostKg > 0.05 && ` (${formatWeight(lostKg, units)} down since the start)`}. The
                  trend is a smoothed average (α = 0.1) so daily water swings don’t hide real
                  progress.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button
                    variant="secondary"
                    icon={<RotateCcw size={16} />}
                    onClick={() => setConfirm(true)}
                  >
                    Re-plan from today
                  </Button>
                  <span className="text-[13px] text-text-2">
                    Restarts the projection from your current trend weight.
                  </span>
                </div>
              </>
            ) : (
              <p className="mt-3 text-text-2">
                Log a few weigh-ins below and your trend line, dots and status appear here.
              </p>
            )}
          </Card>

          <Card>
            <SectionTitle>Weight log</SectionTitle>
            <WeightLog />
          </Card>
        </div>

        {plan && recipes.status === 'ready' && (
          <Card>
            <SectionTitle>This week’s planned calories</SectionTitle>
            <WeeklyBars plan={plan} index={recipes.index} target={targets.kcal} />
            <p className="mt-2 text-[13px] text-text-2">
              Summary:{' '}
              {weeklyRows(plan, recipes.index, targets.kcal)
                .map((r) => `${r.day} ${r.kcal.toLocaleString()}`)
                .join(', ')}{' '}
              kcal against a {targets.kcal.toLocaleString()} kcal target.
            </p>
          </Card>
        )}
      </div>

      <Sheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Re-plan from today?"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button onClick={doReplan}>Re-plan</Button>
          </div>
        }
      >
        {latest && (
          <p>
            Your projection will restart today at your trend weight of{' '}
            <span className="font-semibold">{formatWeight(latest.trendKg, units)}</span>. Your
            calorie target is recalculated and this week’s portions are rebalanced. Your weight log
            is kept.
          </p>
        )}
      </Sheet>
    </>
  );
}
