import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Goal, Profile } from '../lib/calc/targets';
import type { Units } from '../lib/calc/units';
import { todayIso } from '../lib/dates';
import type { Prefs, WeekPlan } from '../lib/planner/types';
import { migrate } from '../lib/storage/migrations';
import { safeStorage } from '../lib/storage/safeStorage';
import {
  defaultData,
  SCHEMA_VERSION,
  STORAGE_KEY,
  type PersistedData,
  type Theme,
  type WeightLog,
} from '../lib/storage/schema';

export interface AppState extends PersistedData {
  setUnits: (units: Units) => void;
  setTheme: (theme: Theme) => void;
  setProfile: (patch: Partial<Profile>) => void;
  setGoal: (patch: Partial<Goal>) => void;
  setPrefs: (patch: Partial<Prefs>) => void;
  completeOnboarding: () => void;
  setPlan: (plan: WeekPlan | null, edited?: boolean) => void;
  addWeight: (date: string, kg: number) => void;
  updateWeight: (id: string, patch: Partial<Omit<WeightLog, 'id'>>) => void;
  deleteWeight: (id: string) => void;
  /** Restart the projection from today at the given (trend) weight. */
  replan: (weightKg: number, date?: string) => void;
  replaceAll: (data: PersistedData) => void;
  reset: () => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export const useStore = create<AppState>()(
  persist(
    (set) => ({
      ...defaultData(todayIso()),
      setUnits: (units) => set({ units }),
      setTheme: (theme) => set({ theme }),
      setProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
      setGoal: (patch) => set((s) => ({ goal: { ...s.goal, ...patch } })),
      setPrefs: (patch) => set((s) => ({ prefs: { ...s.prefs, ...patch } })),
      completeOnboarding: () => set({ onboarded: true, startDate: todayIso(), isSample: false }),
      setPlan: (plan, edited = false) => set({ plan, planEdited: edited }),
      addWeight: (date, kg) =>
        set((s) => ({
          // one entry per day: logging the same date again replaces it
          weights: [...s.weights.filter((w) => w.date !== date), { id: uid(), date, kg }],
        })),
      updateWeight: (id, patch) =>
        set((s) => ({ weights: s.weights.map((w) => (w.id === id ? { ...w, ...patch } : w)) })),
      deleteWeight: (id) => set((s) => ({ weights: s.weights.filter((w) => w.id !== id) })),
      replan: (weightKg, date = todayIso()) =>
        set((s) => ({ profile: { ...s.profile, weightKg }, startDate: date })),
      replaceAll: (data) => set({ ...data }),
      reset: () => set({ ...defaultData(todayIso()) }),
    }),
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      storage: createJSONStorage(() => safeStorage),
      migrate: (saved, version) => migrate(saved, version, todayIso()),
      partialize: (s): PersistedData => ({
        onboarded: s.onboarded,
        profile: s.profile,
        goal: s.goal,
        prefs: s.prefs,
        units: s.units,
        theme: s.theme,
        startDate: s.startDate,
        weights: s.weights,
        plan: s.plan,
        planEdited: s.planEdited,
        isSample: s.isSample,
      }),
    },
  ),
);
