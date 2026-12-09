import { useMemo } from 'react';
import { project, type Projection } from '../lib/calc/projection';
import { computeTargets, type Targets } from '../lib/calc/targets';
import { useStore } from './store';

/** Calorie/macro targets for the current profile + goal. */
export function useTargets(): Targets {
  const profile = useStore((s) => s.profile);
  const goal = useStore((s) => s.goal);
  return useMemo(() => computeTargets(profile, goal), [profile, goal]);
}

/** Weekly projection from the plan start date. */
export function useProjection(): Projection {
  const profile = useStore((s) => s.profile);
  const goal = useStore((s) => s.goal);
  const startDate = useStore((s) => s.startDate);
  const units = useStore((s) => s.units);
  const targets = useTargets();
  return useMemo(
    () => project({ profile, goal, kcal: targets.kcal, startDate, units }),
    [profile, goal, targets.kcal, startDate, units],
  );
}
