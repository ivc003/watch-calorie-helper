import { useCallback } from 'react';
import { useRecipes } from '../data/useRecipes';
import { computeTargets } from '../lib/calc/targets';
import { todayIso } from '../lib/dates';
import { balancePortions, generatePlan } from '../lib/planner/generate';
import { newSeed } from '../lib/planner/rng';
import { useStore } from './store';

/** Plan-level actions shared by Profile flows (regenerate after a quiz, rebalance after stats). */
export function usePlanActions() {
  const recipes = useRecipes();

  /** Build a fresh week from the current prefs and targets. */
  const regenerate = useCallback(() => {
    const s = useStore.getState();
    if (recipes.status !== 'ready') {
      s.setPlan(null); // bootstrap regenerates once the library loads
      return;
    }
    const kcal = computeTargets(s.profile, s.goal).kcal;
    s.setPlan(
      generatePlan({
        recipes: recipes.lib.recipes,
        prefs: s.prefs,
        targetKcal: kcal,
        seed: newSeed(),
        startDate: s.plan?.startDate ?? todayIso(),
      }),
    );
  }, [recipes]);

  /** Keep the meals but re-fit portions to the current calorie target. */
  const rebalance = useCallback(() => {
    const s = useStore.getState();
    if (!s.plan || recipes.status !== 'ready') return;
    const kcal = computeTargets(s.profile, s.goal).kcal;
    s.setPlan(balancePortions({ ...s.plan, targetKcal: kcal }, recipes.lib.recipes), s.planEdited);
  }, [recipes]);

  return { regenerate, rebalance };
}
