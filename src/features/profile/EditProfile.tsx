import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useProjection, useTargets } from '../../app/derived';
import { useStore } from '../../app/store';
import { usePlanActions } from '../../app/usePlanActions';
import { Button } from '../../components/Button';
import { Sheet } from '../../components/Sheet';
import { computeTargets } from '../../lib/calc/targets';
import { formatShortDate, todayIso } from '../../lib/dates';
import { ActivityStep } from '../onboarding/ActivityStep';
import { BodyStep, bodyValid } from '../onboarding/BodyStep';
import { GoalStep } from '../onboarding/GoalStep';
import { StepLayout } from '../onboarding/StepLayout';

/** Edit stats and goal on one screen, then confirm the recomputed target before saving. */
export function EditProfile() {
  const navigate = useNavigate();
  const profile = useStore((s) => s.profile);
  const targets = useTargets();
  const projection = useProjection();
  const { rebalance } = usePlanActions();
  // Snapshot so Cancel can restore exactly what was there before.
  const [snapshot] = useState(() => {
    const s = useStore.getState();
    return { profile: s.profile, goal: s.goal, units: s.units, startDate: s.startDate };
  });
  const [confirm, setConfirm] = useState(false);
  // Preview the projection as if it restarts today (Cancel restores the old start date).
  useEffect(() => {
    useStore.setState({ startDate: todayIso() });
  }, []);
  const before = computeTargets(snapshot.profile, snapshot.goal);

  const cancel = () => {
    useStore.setState(snapshot);
    navigate('/profile');
  };
  const save = () => {
    useStore.getState().replan(useStore.getState().profile.weightKg, todayIso());
    rebalance();
    navigate('/profile');
  };

  const valid = bodyValid(profile) && targets.ok;

  return (
    <StepLayout
      title="Edit stats & goal"
      subtitle="Changes restart your projection from today."
      onBack={cancel}
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" size="lg" className="flex-1" onClick={cancel}>
            Cancel
          </Button>
          <Button size="lg" className="flex-1" disabled={!valid} onClick={() => setConfirm(true)}>
            Review changes
          </Button>
        </div>
      }
    >
      <div className="space-y-10">
        <section aria-labelledby="ed-body">
          <h2 id="ed-body" className="title-3 mb-4">
            Body
          </h2>
          <BodyStep />
        </section>
        <section aria-labelledby="ed-act">
          <h2 id="ed-act" className="title-3 mb-4">
            Activity
          </h2>
          <ActivityStep />
        </section>
        <section aria-labelledby="ed-goal">
          <h2 id="ed-goal" className="title-3 mb-4">
            Goal
          </h2>
          <GoalStep />
        </section>
      </div>

      <Sheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Recompute your plan?"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              Keep editing
            </Button>
            <Button onClick={save}>Save &amp; recompute</Button>
          </div>
        }
      >
        <dl className="tabular grid grid-cols-[auto_1fr_1fr] gap-x-4 gap-y-2 text-[15px]">
          <span />
          <dt className="text-text-2">Before</dt>
          <dt className="text-text-2">After</dt>
          <dt className="text-text-2">Daily target</dt>
          <dd>{before.kcal.toLocaleString()} kcal</dd>
          <dd className="font-semibold">{targets.kcal.toLocaleString()} kcal</dd>
          <dt className="text-text-2">Protein</dt>
          <dd>{before.macros.protein} g</dd>
          <dd className="font-semibold">{targets.macros.protein} g</dd>
        </dl>
        <p className="mt-4">
          Your projection restarts today
          {projection.goalDate
            ? ` with a goal date of ${formatShortDate(projection.goalDate, 0)}`
            : ''}
          . This week’s meals stay, with portions refit to the new target. Your weight log is kept.
        </p>
      </Sheet>
    </StepLayout>
  );
}
