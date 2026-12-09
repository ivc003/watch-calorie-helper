import { bmi, bmr, minHealthyWeightKg, type Body, type Sex } from './bmr';
import { activityFactor, type ActivityLevel } from './tdee';

export const KCAL_PER_KG = 7700;

export interface Profile extends Body {
  activity: ActivityLevel;
}

export type GoalType = 'lose' | 'maintain' | 'gain';
export type Pace = 'gentle' | 'standard' | 'ambitious';

export interface Goal {
  type: GoalType;
  targetKg: number;
  pace: Pace;
}

/** Weekly change as a fraction of body weight. */
export const PACE_PCT: Record<'lose' | 'gain', Partial<Record<Pace, number>>> = {
  lose: { gentle: 0.0025, standard: 0.005, ambitious: 0.0075 },
  gain: { gentle: 0.0025, standard: 0.005 },
};
export const MAX_PACE_PCT = 0.01;

export const CALORIE_FLOOR: Record<Sex, number> = { female: 1200, male: 1500, unspecified: 1350 };
export const MAX_DEFICIT_PCT = 0.25;
export const MIN_AGE = 18;
export const MAX_AGE = 80;

export type RailId =
  | 'under18'
  | 'over80'
  | 'targetBmi'
  | 'targetDirection'
  | 'floor'
  | 'deficitCap'
  | 'floorAboveTdee';

export interface Rail {
  id: RailId;
  /** block: the plan can't be made; adjust: we changed your numbers; info: heads-up. */
  severity: 'block' | 'adjust' | 'info';
  message: string;
}

export interface Macros {
  protein: number;
  fat: number;
  carbs: number;
  fiber: number;
}

export interface Targets {
  ok: boolean;
  bmi: number;
  bmr: number;
  tdee: number;
  /** kcal/day to eat. Equals maintenance when the goal is blocked. */
  kcal: number;
  /** Signed kg/week the user asked for (negative = loss). */
  requestedWeeklyKg: number;
  /** Signed kg/week actually implied by `kcal` at today's weight. */
  weeklyKg: number;
  paceReduced: boolean;
  macros: Macros;
  rails: Rail[];
}

export const paceOptions = (type: GoalType): Pace[] =>
  type === 'lose'
    ? ['gentle', 'standard', 'ambitious']
    : type === 'gain'
      ? ['gentle', 'standard']
      : [];

/** Requested weekly change in kg (signed). Unsupported paces clamp to the fastest allowed. */
export function requestedWeeklyKg(goal: Goal, weightKg: number): number {
  if (goal.type === 'maintain') return 0;
  const table = PACE_PCT[goal.type];
  const pct = Math.min(table[goal.pace] ?? table.standard!, MAX_PACE_PCT);
  return (goal.type === 'lose' ? -1 : 1) * pct * weightKg;
}

export const dailyDeltaKcal = (weeklyKg: number): number => (weeklyKg * KCAL_PER_KG) / 7;

const round10 = (n: number) => Math.round(n / 10) * 10;
const ceil10 = (n: number) => Math.ceil(n / 10) * 10;

export function computeMacros(
  kcal: number,
  goalType: GoalType,
  weightKg: number,
  targetKg: number,
  currentBmi: number,
): Macros {
  const refKg = currentBmi >= 30 ? targetKg : weightKg;
  const protein = (goalType === 'maintain' ? 1.2 : 1.6) * refKg;
  const fat = Math.max((0.27 * kcal) / 9, 0.6 * refKg);
  const carbs = Math.max(0, (kcal - protein * 4 - fat * 9) / 4);
  const fiber = (14 * kcal) / 1000;
  return {
    protein: Math.round(protein),
    fat: Math.round(fat),
    carbs: Math.round(carbs),
    fiber: Math.round(fiber),
  };
}

/** Validation-only rails (age, target sanity). Empty when the goal is allowed. */
export function goalBlockers(profile: Profile, goal: Goal): Rail[] {
  const rails: Rail[] = [];
  if (profile.age < MIN_AGE) {
    rails.push({
      id: 'under18',
      severity: 'block',
      message:
        "WATCH isn't designed for you yet. Growing bodies have different needs, so please talk with a doctor, school nurse or dietitian about nutrition goals.",
    });
  } else if (profile.age > MAX_AGE) {
    rails.push({
      id: 'over80',
      severity: 'block',
      message:
        'These formulas are validated for adults 18 to 80. Please plan changes with your doctor.',
    });
  }
  if (goal.type === 'lose' && goal.targetKg >= profile.weightKg) {
    rails.push({
      id: 'targetDirection',
      severity: 'block',
      message: 'For a weight-loss goal, the target needs to be below your current weight.',
    });
  }
  if (goal.type === 'gain' && goal.targetKg <= profile.weightKg) {
    rails.push({
      id: 'targetDirection',
      severity: 'block',
      message: 'For a weight-gain goal, the target needs to be above your current weight.',
    });
  }
  const targetBmi = bmi(goal.targetKg, profile.heightCm);
  if (goal.type !== 'maintain' && targetBmi < 18.5) {
    const min = minHealthyWeightKg(profile.heightCm);
    rails.push({
      id: 'targetBmi',
      severity: 'block',
      message: `That target would put your BMI at ${targetBmi.toFixed(1)}, below the healthy minimum of 18.5. The lowest target we can plan for at your height is ${min.toFixed(1)} kg.`,
    });
  }
  return rails;
}

export function computeTargets(profile: Profile, goal: Goal): Targets {
  const currentBmi = bmi(profile.weightKg, profile.heightCm);
  const restingKcal = bmr(profile);
  const maintenance = restingKcal * activityFactor(profile.activity);
  const floor = CALORIE_FLOOR[profile.sex];
  const requested = requestedWeeklyKg(goal, profile.weightKg);
  const rails = goalBlockers(profile, goal);

  const result = (kcal: number, ok: boolean): Targets => ({
    ok,
    bmi: currentBmi,
    bmr: restingKcal,
    tdee: maintenance,
    kcal,
    requestedWeeklyKg: requested,
    weeklyKg: ok ? ((kcal - maintenance) * 7) / KCAL_PER_KG : 0,
    // Only a safety rail slows the pace (10-kcal rounding doesn't count).
    paceReduced: ok && rails.some((r) => r.severity === 'adjust'),
    macros: computeMacros(
      kcal,
      ok ? goal.type : 'maintain',
      profile.weightKg,
      goal.targetKg,
      currentBmi,
    ),
    rails,
  });

  if (rails.some((r) => r.severity === 'block')) {
    return result(Math.max(round10(maintenance), floor), false);
  }

  if (goal.type === 'maintain') {
    if (floor > maintenance) {
      rails.push({
        id: 'floorAboveTdee',
        severity: 'info',
        message: `We never plan below ${floor} kcal a day, which is a little above your estimated maintenance.`,
      });
    }
    return result(Math.max(round10(maintenance), floor), true);
  }

  const wanted = round10(maintenance + dailyDeltaKcal(requested));

  if (goal.type === 'gain') {
    return result(Math.max(wanted, floor), true);
  }

  // Losing: apply the calorie floor and the 25% deficit cap.
  const deficitMin = ceil10(maintenance * (1 - MAX_DEFICIT_PCT));
  let kcal = wanted;
  if (deficitMin > kcal) {
    kcal = deficitMin;
    rails.push({
      id: 'deficitCap',
      severity: 'adjust',
      message:
        'We cap the deficit at 25% of your daily burn, so this pace is a bit slower than you picked and your timeline is longer.',
    });
  }
  if (floor > kcal) {
    kcal = floor;
    rails.push({
      id: 'floor',
      severity: 'adjust',
      message: `We never plan below ${floor} kcal a day, so your pace is slower than you picked and your timeline is longer.`,
    });
  }
  if (floor >= maintenance) {
    rails.push({
      id: 'floorAboveTdee',
      severity: 'info',
      message:
        'Your estimated burn is close to the calorie floor, so loss will be very slow. Adding daily activity is the safest way to speed it up.',
    });
  }
  return result(kcal, true);
}
