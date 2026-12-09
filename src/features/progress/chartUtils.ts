import { formatShortDate, isoToMs, msToIso } from '../../lib/dates';
import type { PhaseId } from '../../lib/calc/projection';

export const PHASE_FILL: Record<PhaseId, string> = {
  adjustment: 'var(--c-orange)',
  steady: 'var(--c-blue)',
  fineTuning: 'var(--c-green)',
  maintenance: '#8E8E93',
};

export const tickDate = (ms: number) => formatShortDate(msToIso(ms));
export const ms = (iso: string) => isoToMs(iso);

export const AXIS = {
  stroke: 'var(--c-text-2)',
  fontSize: 12,
  tickLine: false,
  axisLine: false,
} as const;

/** Rounded y-domain with a little padding, in display units. */
export function yDomain(values: number[], pad = 2): [number, number] {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  return [Math.floor(lo - pad), Math.ceil(hi + pad)];
}
