import { addDays, daysBetween } from '../dates';
import { bmr } from './bmr';
import { activityFactor } from './tdee';
import { KCAL_PER_KG, type Goal, type Profile } from './targets';
import { milestoneStepKg, type Units } from './units';

export const MAX_WEEKS = 104;
export const MAINTENANCE_WEEKS = 8;

export type PhaseId = 'adjustment' | 'steady' | 'fineTuning' | 'maintenance';

export const PHASE_INFO: Record<PhaseId, { label: string; description: string }> = {
  adjustment: {
    label: 'Adjustment',
    description: 'Water weight can swing the scale while your body adapts. Trust the trend.',
  },
  steady: { label: 'Steady progress', description: 'The long middle stretch. Consistency wins.' },
  fineTuning: {
    label: 'Fine-tuning',
    description: 'The last 15% of the distance. Progress naturally slows as you get close.',
  },
  maintenance: {
    label: 'Maintenance',
    description: 'Goal reached. Eat at your new maintenance to hold it.',
  },
};

export interface ProjectionPoint {
  week: number;
  date: string;
  weightKg: number;
  kcal: number;
  tdee: number;
  phase: PhaseId;
}

export interface Phase {
  id: PhaseId;
  startWeek: number;
  endWeek: number;
  startDate: string;
  endDate: string;
}

export interface Milestone {
  kind: 'percent' | 'step' | 'goal';
  weightKg: number;
  /** Signed change from the start weight. */
  deltaKg: number;
  /** 25 / 50 / 75 / 100 for percent milestones. */
  pct?: number;
  week: number;
  date: string;
}

export interface Projection {
  startDate: string;
  startKg: number;
  targetKg: number;
  points: ProjectionPoint[];
  goalReached: boolean;
  /** Fractional week the goal is reached (undefined when unreachable). */
  goalWeek?: number;
  goalDate?: string;
  /** kcal/day to hold the goal weight afterwards. */
  maintenanceKcal: number;
  phases: Phase[];
  milestones: Milestone[];
  message?: string;
}

export interface ProjectionInput {
  profile: Profile;
  goal: Goal;
  kcal: number;
  startDate: string;
  units?: Units;
}

const tdeeAt = (p: Profile, weightKg: number) =>
  bmr({ ...p, weightKg }) * activityFactor(p.activity);
const dateAtWeek = (start: string, week: number) => addDays(start, week * 7);
const round10 = (n: number) => Math.round(n / 10) * 10;

/**
 * Weekly simulation: each week weight moves by (kcal − TDEE(w)) × 7 / 7700, and TDEE is recomputed
 * from the new weight, so the curve flattens as you approach the goal.
 */
export function project({
  profile,
  goal,
  kcal,
  startDate,
  units = 'imperial',
}: ProjectionInput): Projection {
  const startKg = profile.weightKg;
  const targetKg = goal.type === 'maintain' ? startKg : goal.targetKg;
  const maintenanceKcal = round10(tdeeAt(profile, targetKg));
  const dir = Math.sign(targetKg - startKg); // -1 lose, +1 gain, 0 maintain

  const point = (
    week: number,
    weightKg: number,
    kcalW: number,
    phase: PhaseId,
  ): ProjectionPoint => ({
    week,
    date: dateAtWeek(startDate, week),
    weightKg,
    kcal: kcalW,
    tdee: tdeeAt(profile, weightKg),
    phase,
  });

  if (dir === 0) {
    const points = Array.from({ length: 13 }, (_, w) =>
      point(w, startKg, maintenanceKcal, 'maintenance'),
    );
    return {
      startDate,
      startKg,
      targetKg,
      points,
      goalReached: true,
      goalWeek: 0,
      goalDate: startDate,
      maintenanceKcal,
      phases: [
        {
          id: 'maintenance',
          startWeek: 0,
          endWeek: 12,
          startDate,
          endDate: dateAtWeek(startDate, 12),
        },
      ],
      milestones: [],
    };
  }

  // --- simulate ---
  const raw: { week: number; weightKg: number }[] = [{ week: 0, weightKg: startKg }];
  let w = startKg;
  let goalWeek: number | undefined;
  for (let week = 1; week <= MAX_WEEKS; week++) {
    const next = w + ((kcal - tdeeAt(profile, w)) * 7) / KCAL_PER_KG;
    if ((targetKg - next) * dir <= 0) {
      goalWeek = week - 1 + (targetKg - w) / (next - w);
      raw.push({ week, weightKg: targetKg });
      break;
    }
    raw.push({ week, weightKg: next });
    w = next;
  }
  const goalReached = goalWeek !== undefined;
  const distance = Math.abs(targetKg - startKg);

  // Week at which a given weight is crossed (linear interpolation between weekly points).
  const weekAtWeight = (kg: number): number | undefined => {
    for (let i = 1; i < raw.length; i++) {
      const a = raw[i - 1];
      const b = raw[i];
      // crossed when b is at/past kg in the goal direction and a was still short of it
      if ((b.weightKg - kg) * dir >= 0 && (a.weightKg - kg) * dir < 0) {
        if (i === raw.length - 1 && goalReached && kg === targetKg) return goalWeek;
        return a.week + (kg - a.weightKg) / (b.weightKg - a.weightKg);
      }
    }
    return undefined;
  };

  // --- phases ---
  const endWeek = goalReached ? goalWeek! : raw[raw.length - 1].week;
  const fineStart = weekAtWeight(targetKg - dir * 0.15 * distance);
  const adjEnd = Math.min(2, endWeek);
  const phases: Phase[] = [];
  const addPhase = (id: PhaseId, s: number, e: number) => {
    if (e > s)
      phases.push({
        id,
        startWeek: s,
        endWeek: e,
        startDate: dateAtWeek(startDate, s),
        endDate: dateAtWeek(startDate, e),
      });
  };
  addPhase('adjustment', 0, adjEnd);
  const steadyEnd = fineStart !== undefined ? Math.max(fineStart, adjEnd) : endWeek;
  addPhase('steady', adjEnd, steadyEnd);
  if (fineStart !== undefined) addPhase('fineTuning', steadyEnd, endWeek);
  if (goalReached) addPhase('maintenance', endWeek, Math.ceil(endWeek) + MAINTENANCE_WEEKS);

  const phaseAt = (week: number): PhaseId => {
    for (const p of phases) if (week >= p.startWeek && week < p.endWeek) return p.id;
    return goalReached && week >= endWeek ? 'maintenance' : phases[phases.length - 1].id;
  };

  const points: ProjectionPoint[] = raw.map((r) =>
    point(r.week, r.weightKg, kcal, phaseAt(r.week)),
  );
  if (goalReached) {
    const last = raw[raw.length - 1].week;
    for (let k = 1; k <= MAINTENANCE_WEEKS; k++) {
      points.push(point(last + k, targetKg, maintenanceKcal, 'maintenance'));
    }
  }

  // --- milestones ---
  const milestones: Milestone[] = [];
  const add = (kind: Milestone['kind'], kg: number, pct?: number) => {
    const week = weekAtWeight(kg);
    if (week === undefined) return;
    milestones.push({
      kind,
      weightKg: kg,
      deltaKg: kg - startKg,
      pct,
      week,
      date: dateAtWeek(startDate, week),
    });
  };
  for (const pct of [25, 50, 75]) add('percent', startKg + dir * distance * (pct / 100), pct);
  if (goalReached) add('goal', targetKg, 100);
  const step = milestoneStepKg(units);
  for (let k = 1; k * step < distance - 1e-9; k++) add('step', startKg + dir * k * step);
  milestones.sort((a, b) => a.week - b.week || (a.kind === 'step' ? 1 : -1));

  let message: string | undefined;
  if (!goalReached) {
    const finalKg = raw[raw.length - 1].weightKg;
    const stalled = Math.abs(finalKg - raw[raw.length - 2].weightKg) < 0.01;
    message = stalled
      ? 'At this calorie target your weight levels off before the goal. Consider a closer goal or more daily activity.'
      : `The goal is more than ${MAX_WEEKS} weeks away at this pace. Consider a closer first goal.`;
  }

  return {
    startDate,
    startKg,
    targetKg,
    points,
    goalReached,
    goalWeek,
    goalDate: goalReached ? dateAtWeek(startDate, goalWeek!) : undefined,
    maintenanceKcal,
    phases,
    milestones,
    message,
  };
}

/** Projected weight on a calendar date (clamped to the projection's range). */
export function projectedWeightOn(p: Projection, date: string): number {
  const week = daysBetween(p.startDate, date) / 7;
  const pts = p.points;
  if (week <= pts[0].week) return pts[0].weightKg;
  for (let i = 1; i < pts.length; i++) {
    if (week <= pts[i].week) {
      const a = pts[i - 1];
      const b = pts[i];
      return a.weightKg + ((week - a.week) / (b.week - a.week)) * (b.weightKg - a.weightKg);
    }
  }
  return pts[pts.length - 1].weightKg;
}
