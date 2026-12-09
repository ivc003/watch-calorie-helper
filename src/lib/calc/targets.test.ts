import { describe, expect, it } from 'vitest';
import {
  CALORIE_FLOOR,
  computeMacros,
  computeTargets,
  dailyDeltaKcal,
  paceOptions,
  requestedWeeklyKg,
  type Goal,
  type Profile,
} from './targets';

const man: Profile = { sex: 'male', age: 30, heightCm: 180, weightKg: 90, activity: 'moderate' };
// BMR = 900 + 1125 - 150 + 5 = 1880; TDEE = 2914
const lose = (pace: Goal['pace'], targetKg = 80): Goal => ({ type: 'lose', targetKg, pace });

describe('pace', () => {
  it('uses 0.25 / 0.5 / 0.75 % of body weight for loss', () => {
    expect(requestedWeeklyKg(lose('gentle'), 100)).toBeCloseTo(-0.25);
    expect(requestedWeeklyKg(lose('standard'), 100)).toBeCloseTo(-0.5);
    expect(requestedWeeklyKg(lose('ambitious'), 100)).toBeCloseTo(-0.75);
  });
  it('gain offers gentle and standard only; ambitious clamps to standard', () => {
    expect(paceOptions('gain')).toEqual(['gentle', 'standard']);
    expect(requestedWeeklyKg({ type: 'gain', targetKg: 110, pace: 'ambitious' }, 100)).toBeCloseTo(
      0.5,
    );
  });
  it('maintain has zero change', () => {
    expect(requestedWeeklyKg({ type: 'maintain', targetKg: 90, pace: 'standard' }, 90)).toBe(0);
  });
  it('converts weekly kg to daily kcal at 7700 kcal/kg', () => {
    expect(dailyDeltaKcal(-0.5)).toBeCloseTo(-550);
  });
});

describe('computeTargets', () => {
  it('computes BMR, TDEE and a standard-pace deficit', () => {
    const t = computeTargets(man, lose('standard'));
    expect(t.ok).toBe(true);
    expect(t.bmr).toBe(1880);
    expect(t.tdee).toBeCloseTo(2914);
    // 0.45 kg/week → 495 kcal/day → 2419 → rounded 2420
    expect(t.kcal).toBe(2420);
    expect(t.paceReduced).toBe(false);
    expect(t.rails).toEqual([]);
    expect(t.weeklyKg).toBeCloseTo(-0.449, 2);
  });

  it('maintain eats at TDEE', () => {
    const t = computeTargets(man, { type: 'maintain', targetKg: 90, pace: 'standard' });
    expect(t.kcal).toBe(2910);
    expect(t.weeklyKg).toBeCloseTo(0, 1);
  });

  it('gain adds a surplus', () => {
    const t = computeTargets(
      { ...man, weightKg: 70 },
      { type: 'gain', targetKg: 75, pace: 'standard' },
    );
    expect(t.kcal).toBeGreaterThan(t.tdee);
    expect(t.weeklyKg).toBeCloseTo(0.35, 1);
  });

  it('caps the deficit at 25% of TDEE and says the timeline extends', () => {
    // Heavy sedentary person on ambitious pace: 0.75% of 150 kg = 1.125 kg/wk → ~1237 kcal/day deficit
    const p: Profile = {
      sex: 'male',
      age: 40,
      heightCm: 175,
      weightKg: 150,
      activity: 'sedentary',
    };
    const t = computeTargets(p, lose('ambitious', 100));
    expect(t.kcal).toBeGreaterThanOrEqual(0.75 * t.tdee);
    expect(t.kcal - t.tdee * 0.75).toBeLessThan(10);
    expect(t.paceReduced).toBe(true);
    expect(t.rails.map((r) => r.id)).toContain('deficitCap');
    expect(t.rails.find((r) => r.id === 'deficitCap')!.message).toMatch(/timeline is longer/);
  });

  it('never goes below the sex-specific calorie floor', () => {
    const small: Profile = {
      sex: 'female',
      age: 55,
      heightCm: 152,
      weightKg: 62,
      activity: 'sedentary',
    };
    const t = computeTargets(small, lose('ambitious', 52));
    expect(t.kcal).toBe(CALORIE_FLOOR.female);
    expect(t.rails.map((r) => r.id)).toContain('floor');
    expect(t.paceReduced).toBe(true);
  });

  it('uses floors 1200 / 1500 / 1350', () => {
    expect(CALORIE_FLOOR).toEqual({ female: 1200, male: 1500, unspecified: 1350 });
    const t = computeTargets(
      { sex: 'unspecified', age: 70, heightCm: 150, weightKg: 55, activity: 'sedentary' },
      lose('standard', 50),
    );
    expect(t.kcal).toBeGreaterThanOrEqual(1350);
  });

  it('blocks a target weight below BMI 18.5 and explains the minimum', () => {
    const t = computeTargets(man, lose('standard', 55));
    expect(t.ok).toBe(false);
    const rail = t.rails.find((r) => r.id === 'targetBmi')!;
    expect(rail.severity).toBe('block');
    expect(rail.message).toMatch(/59\.9 kg/);
  });

  it('blocks under 18 with a kind message, and over 80', () => {
    const kid = computeTargets({ ...man, age: 16 }, lose('standard'));
    expect(kid.ok).toBe(false);
    expect(kid.rails[0]).toMatchObject({ id: 'under18', severity: 'block' });
    expect(kid.rails[0].message).toMatch(/isn't designed for you yet/);
    expect(computeTargets({ ...man, age: 81 }, lose('standard')).ok).toBe(false);
    expect(computeTargets({ ...man, age: 18 }, lose('standard')).ok).toBe(true);
    expect(computeTargets({ ...man, age: 80 }, lose('standard')).ok).toBe(true);
  });

  it('blocks a target in the wrong direction', () => {
    expect(computeTargets(man, lose('standard', 95)).rails[0].id).toBe('targetDirection');
    expect(computeTargets(man, { type: 'gain', targetKg: 85, pace: 'gentle' }).rails[0].id).toBe(
      'targetDirection',
    );
  });
});

describe('macros', () => {
  it('protein 1.6 g/kg when losing, fat 27%, carbs remainder, fiber 14 g/1000 kcal', () => {
    const m = computeMacros(2400, 'lose', 90, 80, 27.8);
    expect(m.protein).toBe(144);
    expect(m.fat).toBe(72); // 0.27 * 2400 / 9
    expect(m.carbs).toBe(Math.round((2400 - 144 * 4 - 72 * 9) / 4));
    expect(m.fiber).toBe(34);
  });
  it('protein 1.2 g/kg when maintaining', () => {
    expect(computeMacros(2400, 'maintain', 90, 90, 27.8).protein).toBe(108);
  });
  it('uses goal weight for protein when BMI ≥ 30', () => {
    expect(computeMacros(2400, 'lose', 120, 90, 37).protein).toBe(144);
  });
  it('fat never drops below 0.6 g/kg', () => {
    // 1500 kcal * 27% / 9 = 45 g, but 0.6 * 100 kg = 60 g
    expect(computeMacros(1500, 'lose', 100, 90, 29).fat).toBe(60);
  });
  it('macro calories add back up to the target', () => {
    const m = computeMacros(2000, 'lose', 70, 65, 23);
    expect(m.protein * 4 + m.carbs * 4 + m.fat * 9).toBeGreaterThan(1985);
    expect(m.protein * 4 + m.carbs * 4 + m.fat * 9).toBeLessThan(2015);
  });
});
