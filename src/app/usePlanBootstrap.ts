import { useEffect } from 'react';
import { useRecipes } from '../data/useRecipes';
import { todayIso } from '../lib/dates';
import { generatePlan } from '../lib/planner/generate';
import { newSeed } from '../lib/planner/rng';
import { useTargets } from './derived';
import { useStore } from './store';

export const SAMPLE_SEED = 20261208;

/** Generates the first week of meals once the library is loaded and no plan exists yet. */
export function usePlanBootstrap() {
  const recipes = useRecipes();
  const plan = useStore((s) => s.plan);
  const prefs = useStore((s) => s.prefs);
  const isSample = useStore((s) => s.isSample);
  const setPlan = useStore((s) => s.setPlan);
  const targets = useTargets();

  useEffect(() => {
    if (plan || recipes.status !== 'ready') return;
    setPlan(
      generatePlan({
        recipes: recipes.lib.recipes,
        prefs,
        targetKcal: targets.kcal,
        seed: isSample ? SAMPLE_SEED : newSeed(),
        startDate: todayIso(),
      }),
    );
  }, [plan, recipes, prefs, targets.kcal, isSample, setPlan]);
}
