import { describe, expect, it } from 'vitest';
import { latestTrend } from '../calc/trend';
import { mulberry32 } from '../planner/rng';
import { migrate } from './migrations';
import { SAMPLE_DAYS, sampleData } from './sample';
import { defaultData } from './schema';

const today = '2026-12-08';

describe('migrate', () => {
  it('returns defaults for garbage', () => {
    expect(migrate(null, 0, today)).toEqual(defaultData(today));
    expect(migrate('nope', 1, today)).toEqual(defaultData(today));
  });
  it('fills missing fields with defaults and keeps known ones', () => {
    const m = migrate({ onboarded: true, profile: { age: 44 }, units: 'metric' }, 1, today);
    expect(m.onboarded).toBe(true);
    expect(m.profile.age).toBe(44);
    expect(m.profile.heightCm).toBe(170);
    expect(m.units).toBe('metric');
    expect(m.prefs.diet).toBe('omnivore');
  });
  it('upgrades v0 weightLog to weights and drops bad entries', () => {
    const m = migrate(
      {
        weightLog: [
          { id: 'a', date: '2026-12-01', kg: 80 },
          { id: 'b', date: 5, kg: 'x' },
        ],
      },
      0,
      today,
    );
    expect(m.weights).toEqual([{ id: 'a', date: '2026-12-01', kg: 80 }]);
    expect('weightLog' in m).toBe(false);
  });
});

describe('sample data', () => {
  const s = sampleData(today);
  it('is an onboarded demo user with ~5 weeks of logs ending today', () => {
    expect(s.onboarded).toBe(true);
    expect(s.isSample).toBe(true);
    expect(s.weights.length).toBeGreaterThan(SAMPLE_DAYS * 0.65);
    expect(s.weights[0].date).toBe('2026-11-03');
    expect(s.weights.at(-1)!.date).toBe(today);
  });
  it('shows realistic downward progress', () => {
    const trend = latestTrend(s.weights)!;
    expect(trend.trendKg).toBeLessThan(s.profile.weightKg - 1);
    expect(trend.trendKg).toBeGreaterThan(s.profile.weightKg - 6);
  });
  it('is deterministic', () => {
    expect(sampleData(today)).toEqual(sampleData(today));
  });
});

describe('rng', () => {
  it('is reproducible from a seed', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
