import type { Goal, Profile } from '../calc/targets';
import type { Units } from '../calc/units';
import { DEFAULT_PREFS, type Prefs, type WeekPlan } from '../planner/types';

export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'watch-state';

export type Theme = 'system' | 'light' | 'dark';

export interface WeightLog {
  id: string;
  date: string;
  kg: number;
}

/** Everything that is saved to localStorage. Metric throughout. */
export interface PersistedData {
  onboarded: boolean;
  /** Body stats at the start of the current plan (weight = start weight). */
  profile: Profile;
  goal: Goal;
  prefs: Prefs;
  units: Units;
  theme: Theme;
  /** Day the projection starts (ISO). */
  startDate: string;
  weights: WeightLog[];
  plan: WeekPlan | null;
  /** True once the user changed the generated plan by hand. */
  planEdited: boolean;
  isSample: boolean;
}

export function defaultData(today: string): PersistedData {
  return {
    onboarded: false,
    profile: { sex: 'unspecified', age: 30, heightCm: 170, weightKg: 75, activity: 'light' },
    goal: { type: 'lose', targetKg: 68, pace: 'standard' },
    prefs: { ...DEFAULT_PREFS },
    units: 'imperial',
    theme: 'system',
    startDate: today,
    weights: [],
    plan: null,
    planEdited: false,
    isSample: false,
  };
}
