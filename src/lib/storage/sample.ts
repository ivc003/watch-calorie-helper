import { project, projectedWeightOn } from '../calc/projection';
import { computeTargets, type Goal, type Profile } from '../calc/targets';
import { addDays } from '../dates';
import { gaussian, mulberry32 } from '../planner/rng';
import type { Prefs } from '../planner/types';
import { defaultData, type PersistedData, type WeightLog } from './schema';

export const SAMPLE_DAYS = 35;

export const SAMPLE_PROFILE: Profile = {
  sex: 'female',
  age: 32,
  heightCm: 165,
  weightKg: 82,
  activity: 'light',
};
export const SAMPLE_GOAL: Goal = { type: 'lose', targetKg: 70, pace: 'standard' };
export const SAMPLE_PREFS: Prefs = {
  diet: 'omnivore',
  allergens: [],
  dislikes: ['beef'],
  cuisines: ['thai', 'indian', 'chinese', 'japanese'],
  spice: 'medium',
  maxTime: 30,
  skill: 'comfortable',
  budget: 2,
  snacks: 1,
  mealPrep: true,
};

/**
 * A demo user who started 5 weeks ago: realistic daily weigh-ins (water-weight noise,
 * a few skipped days, a weekend bump) tracking slightly ahead of the projection.
 */
export function sampleData(today: string, seed = 42): PersistedData {
  const startDate = addDays(today, -SAMPLE_DAYS);
  const targets = computeTargets(SAMPLE_PROFILE, SAMPLE_GOAL);
  const projection = project({
    profile: SAMPLE_PROFILE,
    goal: SAMPLE_GOAL,
    kcal: targets.kcal,
    startDate,
  });
  const rand = mulberry32(seed);
  const weights: WeightLog[] = [];
  for (let d = 0; d <= SAMPLE_DAYS; d++) {
    const date = addDays(startDate, d);
    if (d > 0 && d < SAMPLE_DAYS && rand() < 0.18) continue; // skipped days
    const expected = projectedWeightOn(projection, date);
    const early = d < 14 ? -0.35 * (d / 14) : -0.35; // early water-weight drop
    const weekend = new Date(`${date}T00:00:00Z`).getUTCDay() === 1 ? 0.3 : 0; // Monday bump
    const kg = expected + early + weekend + gaussian(rand) * 0.3;
    weights.push({ id: `sample-${d}`, date, kg: Math.round(kg * 10) / 10 });
  }
  return {
    ...defaultData(today),
    onboarded: true,
    profile: SAMPLE_PROFILE,
    goal: SAMPLE_GOAL,
    prefs: SAMPLE_PREFS,
    startDate,
    weights,
    isSample: true,
  };
}
