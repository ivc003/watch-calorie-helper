import { describe, expect, it } from 'vitest';
import { addDays, daysBetween, formatShortDate } from '../dates';
import { MAX_WEEKS, project, projectedWeightOn } from './projection';
import { computeTargets, type Goal, type Profile } from './targets';
import { lbToKg } from './units';

const profile: Profile = {
  sex: 'male',
  age: 30,
  heightCm: 180,
  weightKg: 90,
  activity: 'moderate',
};
const goal: Goal = { type: 'lose', targetKg: 80, pace: 'standard' };
const start = '2026-12-08';

function run(p = profile, g = goal, units: 'imperial' | 'metric' = 'metric') {
  const t = computeTargets(p, g);
  return project({ profile: p, goal: g, kcal: t.kcal, startDate: start, units });
}

describe('dates', () => {
  it('adds days across month and year boundaries', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(daysBetween('2026-12-08', '2027-01-05')).toBe(28);
    expect(formatShortDate('2027-01-12', 2026)).toBe('Jan 12, 2027');
    expect(formatShortDate('2027-01-12', 2027)).toBe('Jan 12');
  });
});

describe('projection', () => {
  const p = run();

  it('reaches the goal and reports a goal date', () => {
    expect(p.goalReached).toBe(true);
    expect(p.goalWeek).toBeGreaterThan(20);
    expect(p.goalWeek).toBeLessThan(MAX_WEEKS);
    expect(p.goalDate).toBe(addDays(start, p.goalWeek! * 7));
  });

  it('starts at today’s weight and moves monotonically toward the goal', () => {
    expect(p.points[0]).toMatchObject({ week: 0, date: start, weightKg: 90 });
    const pre = p.points.filter((x) => x.phase !== 'maintenance');
    for (let i = 1; i < pre.length; i++) expect(pre[i].weightKg).toBeLessThan(pre[i - 1].weightKg);
  });

  it('flattens: weekly loss shrinks as TDEE falls with weight', () => {
    const drops = p.points.slice(1, 20).map((x, i) => p.points[i].weightKg - x.weightKg);
    expect(drops[0]).toBeGreaterThan(drops[drops.length - 1]);
    // first week ≈ (2420 − 2914) × 7 / 7700
    expect(drops[0]).toBeCloseTo(((2914 - 2420) * 7) / 7700, 2);
  });

  it('is slower than a naive straight line at the starting rate', () => {
    const naiveWeeks = 10 / (((2914 - 2420) * 7) / 7700);
    expect(p.goalWeek!).toBeGreaterThan(naiveWeeks);
  });

  it('labels phases: adjustment, steady, fine-tuning, maintenance in order', () => {
    expect(p.phases.map((x) => x.id)).toEqual([
      'adjustment',
      'steady',
      'fineTuning',
      'maintenance',
    ]);
    expect(p.phases[0]).toMatchObject({ startWeek: 0, endWeek: 2 });
    // fine-tuning covers the last 15% of the distance (85% of 10 kg lost)
    const fine = p.phases[2];
    expect(projectedWeightOn(p, fine.startDate)).toBeCloseTo(81.5, 1);
    expect(fine.endWeek).toBeCloseTo(p.goalWeek!, 6);
  });

  it('adds maintenance weeks at the new TDEE after the goal', () => {
    const maint = p.points.filter((x) => x.phase === 'maintenance');
    expect(maint.length).toBeGreaterThanOrEqual(8);
    for (const m of maint) expect(m.weightKg).toBe(80);
    expect(maint[maint.length - 1].kcal).toBe(p.maintenanceKcal);
    expect(p.maintenanceKcal).toBeLessThan(2914);
  });

  it('places milestones at 25/50/75/100% and every 2.5 kg', () => {
    const pct = p.milestones.filter((m) => m.pct).map((m) => m.pct);
    expect(pct).toEqual([25, 50, 75, 100]);
    const steps = p.milestones.filter((m) => m.kind === 'step').map((m) => m.weightKg);
    expect(steps).toEqual([87.5, 85, 82.5]);
    for (let i = 1; i < p.milestones.length; i++)
      expect(p.milestones[i].week).toBeGreaterThanOrEqual(p.milestones[i - 1].week);
    expect(p.milestones.at(-1)).toMatchObject({ kind: 'goal', weightKg: 80, date: p.goalDate });
  });

  it('uses 5 lb steps in imperial', () => {
    const imp = run(profile, goal, 'imperial');
    const steps = imp.milestones.filter((m) => m.kind === 'step');
    expect(steps[0].deltaKg).toBeCloseTo(-lbToKg(5), 6);
    expect(steps).toHaveLength(4); // 5, 10, 15, 20 lb of a 22 lb goal
  });

  it('handles weight gain', () => {
    const g = run({ ...profile, weightKg: 65 }, { type: 'gain', targetKg: 70, pace: 'standard' });
    expect(g.goalReached).toBe(true);
    expect(g.points[1].weightKg).toBeGreaterThan(65);
  });

  it('maintain is a flat line with no milestones', () => {
    const m = run(profile, { type: 'maintain', targetKg: 90, pace: 'standard' });
    expect(m.goalReached).toBe(true);
    expect(new Set(m.points.map((x) => x.weightKg))).toEqual(new Set([90]));
    expect(m.milestones).toEqual([]);
  });

  it('caps at 104 weeks and says when the goal is unreachable', () => {
    // Huge goal at gentle pace
    const far = run(
      { ...profile, weightKg: 160, heightCm: 185 },
      { type: 'lose', targetKg: 70, pace: 'gentle' },
    );
    expect(far.goalReached).toBe(false);
    expect(far.goalDate).toBeUndefined();
    expect(far.points.at(-1)!.week).toBe(MAX_WEEKS);
    expect(far.message).toBeTruthy();
    expect(far.milestones.some((m) => m.kind === 'goal')).toBe(false);
  });

  it('interpolates projected weight on any date', () => {
    expect(projectedWeightOn(p, start)).toBe(90);
    const mid = projectedWeightOn(p, addDays(start, 3));
    expect(mid).toBeLessThan(90);
    expect(mid).toBeGreaterThan(p.points[1].weightKg);
    expect(projectedWeightOn(p, '2030-01-01')).toBe(80);
  });
});
