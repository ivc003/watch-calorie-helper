import { addDays, daysBetween } from '../dates';
import type { GoalType } from './targets';

export const TREND_ALPHA = 0.1;
export const STATUS_BAND = 0.01;

export interface WeightEntry {
  date: string;
  kg: number;
}

export interface DailyWeight {
  date: string;
  kg: number;
  logged: boolean;
}

export interface TrendPoint {
  date: string;
  trendKg: number;
  /** The weight actually logged that day, if any. */
  rawKg?: number;
}

/** Sorted, one entry per day (last one wins), with missing days linearly interpolated. */
export function dailySeries(entries: WeightEntry[]): DailyWeight[] {
  const byDate = new Map<string, number>();
  for (const e of entries) byDate.set(e.date, e.kg);
  const sorted = [...byDate.entries()].sort(([a], [b]) => (a < b ? -1 : 1));
  const out: DailyWeight[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const [date, kg] = sorted[i];
    out.push({ date, kg, logged: true });
    const next = sorted[i + 1];
    if (!next) break;
    const gap = daysBetween(date, next[0]);
    for (let d = 1; d < gap; d++) {
      out.push({ date: addDays(date, d), kg: kg + ((next[1] - kg) * d) / gap, logged: false });
    }
  }
  return out;
}

/** Exponentially smoothed moving average of daily weight (α = 0.1). */
export function trendSeries(entries: WeightEntry[], alpha = TREND_ALPHA): TrendPoint[] {
  const days = dailySeries(entries);
  const out: TrendPoint[] = [];
  let trend = days[0]?.kg ?? 0;
  for (const d of days) {
    trend += alpha * (d.kg - trend);
    out.push({ date: d.date, trendKg: trend, rawKg: d.logged ? d.kg : undefined });
  }
  return out;
}

export function latestTrend(entries: WeightEntry[]): TrendPoint | undefined {
  return trendSeries(entries).at(-1);
}

export type ProgressStatus = 'ahead' | 'onTrack' | 'behind';

export const STATUS_LABEL: Record<ProgressStatus, string> = {
  ahead: 'Ahead',
  onTrack: 'On track',
  behind: 'Behind',
};

/** Compare trend weight to the projection on the same day, within a ±1% band. */
export function progressStatus(
  trendKg: number,
  projectedKg: number,
  goalType: GoalType,
): ProgressStatus {
  const band = STATUS_BAND * projectedKg;
  const diff = trendKg - projectedKg;
  if (Math.abs(diff) <= band) return 'onTrack';
  if (goalType === 'maintain') return 'behind';
  const better = goalType === 'lose' ? diff < 0 : diff > 0;
  return better ? 'ahead' : 'behind';
}
