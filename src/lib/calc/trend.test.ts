import { describe, expect, it } from 'vitest';
import { dailySeries, latestTrend, progressStatus, trendSeries } from './trend';

describe('dailySeries', () => {
  it('sorts, dedupes by date (last wins) and interpolates gaps', () => {
    const s = dailySeries([
      { date: '2026-12-04', kg: 88 },
      { date: '2026-12-01', kg: 90 },
      { date: '2026-12-01', kg: 91 },
    ]);
    expect(s.map((d) => d.date)).toEqual(['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);
    expect(s[0]).toEqual({ date: '2026-12-01', kg: 91, logged: true });
    expect(s[1].kg).toBeCloseTo(90);
    expect(s[2].kg).toBeCloseTo(89);
    expect(s[1].logged).toBe(false);
    expect(s[3].logged).toBe(true);
  });
  it('is empty for no entries', () => {
    expect(dailySeries([])).toEqual([]);
    expect(latestTrend([])).toBeUndefined();
  });
});

describe('trendSeries (EWMA α = 0.1)', () => {
  it('starts at the first weight and moves 10% toward each new day', () => {
    const t = trendSeries([
      { date: '2026-12-01', kg: 90 },
      { date: '2026-12-02', kg: 80 },
    ]);
    expect(t[0].trendKg).toBe(90);
    expect(t[1].trendKg).toBeCloseTo(89);
    expect(t[1].rawKg).toBe(80);
  });
  it('smooths noise: trend varies far less than raw weigh-ins', () => {
    const entries = Array.from({ length: 30 }, (_, i) => ({
      date: `2026-11-${String(i + 1).padStart(2, '0')}`,
      kg: 85 + (i % 2 === 0 ? 1 : -1),
    }));
    const t = trendSeries(entries);
    const late = t.slice(15).map((p) => p.trendKg);
    expect(Math.max(...late) - Math.min(...late)).toBeLessThan(0.5);
    expect(t.at(-1)!.trendKg).toBeCloseTo(85, 0);
  });
  it('fills missing days and marks only logged days with rawKg', () => {
    const t = trendSeries([
      { date: '2026-12-01', kg: 90 },
      { date: '2026-12-05', kg: 89 },
    ]);
    expect(t).toHaveLength(5);
    expect(t.filter((p) => p.rawKg !== undefined)).toHaveLength(2);
  });
});

describe('progressStatus (±1% band)', () => {
  it('losing: below projection is ahead, above is behind', () => {
    // band at 85 kg is ±0.85 kg
    expect(progressStatus(84.2, 85, 'lose')).toBe('onTrack');
    expect(progressStatus(85.8, 85, 'lose')).toBe('onTrack');
    expect(progressStatus(84, 85, 'lose')).toBe('ahead');
    expect(progressStatus(86, 85, 'lose')).toBe('behind');
  });
  it('gaining: above projection is ahead', () => {
    expect(progressStatus(72, 70, 'gain')).toBe('ahead');
    expect(progressStatus(68, 70, 'gain')).toBe('behind');
    expect(progressStatus(70.5, 70, 'gain')).toBe('onTrack');
  });
  it('maintaining: off the band either way is behind', () => {
    expect(progressStatus(80, 80.5, 'maintain')).toBe('onTrack');
    expect(progressStatus(78, 80, 'maintain')).toBe('behind');
    expect(progressStatus(82, 80, 'maintain')).toBe('behind');
  });
});
