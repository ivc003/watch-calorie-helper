import { defaultData, SCHEMA_VERSION, type PersistedData } from './schema';

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Bring saved data from any older schema version up to SCHEMA_VERSION.
 * Unknown or corrupt fields fall back to defaults instead of crashing the app.
 */
export function migrate(saved: unknown, fromVersion: number, today: string): PersistedData {
  const base = defaultData(today);
  if (!isObj(saved)) return base;

  let s: Record<string, unknown> = { ...saved };

  // v0 (pre-release) stored `weightLog` instead of `weights` and had no `isSample`.
  if (fromVersion < 1) {
    if (Array.isArray(s.weightLog) && !Array.isArray(s.weights)) s.weights = s.weightLog;
    delete s.weightLog;
  }

  s = {
    ...base,
    ...s,
    profile: isObj(s.profile) ? { ...base.profile, ...s.profile } : base.profile,
    goal: isObj(s.goal) ? { ...base.goal, ...s.goal } : base.goal,
    prefs: isObj(s.prefs) ? { ...base.prefs, ...s.prefs } : base.prefs,
    weights: Array.isArray(s.weights)
      ? (s.weights as unknown[]).filter(
          (w): w is PersistedData['weights'][number] =>
            isObj(w) && typeof w.date === 'string' && typeof w.kg === 'number' && w.kg > 0,
        )
      : [],
  };
  return s as unknown as PersistedData;
}

export { SCHEMA_VERSION };
