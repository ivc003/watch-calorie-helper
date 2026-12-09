import type { Meal, Recipe } from '../../data/types';
import { eligibleRecipes } from './filter';
import { chosen, dayTotals, indexRecipes } from './plan';
import { mulberry32 } from './rng';
import { bestServings, scoreRecipe, slotKcal } from './score';
import { SERVING_STEPS, type PlanDay, type PlanSlot, type Prefs, type WeekPlan } from './types';

export const DAYS = 7;
const NO_REPEAT_DAYS = 3;
const MAX_CUISINE_STREAK = 3;
const OPTIONS = 3;

export interface GenerateInput {
  recipes: readonly Recipe[];
  prefs: Prefs;
  targetKcal: number;
  seed: number;
  startDate: string;
}

/**
 * Build a 7-day plan. Hard filters (diet, allergens) are applied first and never relaxed.
 * Then each slot ranks eligible recipes by score + small seeded jitter, with variety rules:
 * no recipe twice within 3 days (except meal-prep leftovers), no cuisine more than 3 days running
 * in the same slot. Each slot keeps the winner plus 2 alternates.
 */
export function generatePlan({
  recipes,
  prefs,
  targetKcal,
  seed,
  startDate,
}: GenerateInput): WeekPlan {
  const rand = mulberry32(seed);
  const pool: Record<Meal, Recipe[]> = {
    breakfast: eligibleRecipes(recipes, prefs.diet, prefs.allergens, 'breakfast'),
    lunch: eligibleRecipes(recipes, prefs.diet, prefs.allergens, 'lunch'),
    dinner: eligibleRecipes(recipes, prefs.diet, prefs.allergens, 'dinner'),
    snack: eligibleRecipes(recipes, prefs.diet, prefs.allergens, 'snack'),
  };
  const days: PlanDay[] = [];
  // per-day record of recipes used (for the 3-day rule) and cuisine per meal (streak rule)
  const used: Set<string>[] = [];
  const cuisineBy: Record<Meal, string[]> = { breakfast: [], lunch: [], dinner: [], snack: [] };

  const rank = (meal: Meal, d: number, kcal: number, exclude: Set<string>) => {
    const recent = new Set<string>();
    for (let k = Math.max(0, d - (NO_REPEAT_DAYS - 1)); k < d; k++)
      used[k]?.forEach((id) => recent.add(id));
    const hist = cuisineBy[meal];
    const streak =
      d >= MAX_CUISINE_STREAK &&
      hist.slice(d - MAX_CUISINE_STREAK, d).every((c) => c === hist[d - 1])
        ? hist[d - 1]
        : undefined;
    return pool[meal]
      .filter((r) => !exclude.has(r.id))
      .map((r) => {
        let s = scoreRecipe(r, prefs, kcal).total + rand() * 1.5;
        if (recent.has(r.id)) s -= 100;
        if (streak && r.cuisine === streak) s -= 100;
        return { r, s };
      })
      .sort((a, b) => b.s - a.s)
      .map((x) => x.r);
  };

  const makeSlot = (meal: Meal, d: number, kcal: number, exclude: Set<string>): PlanSlot => {
    const ranked = rank(meal, d, kcal, exclude);
    return {
      options: ranked
        .slice(0, OPTIONS)
        .map((r) => ({ recipeId: r.id, servings: bestServings(r, kcal) })),
      selected: 0,
    };
  };

  for (let d = 0; d < DAYS; d++) {
    const today = new Set<string>();
    const pick = (meal: Meal): PlanSlot => {
      const slot = makeSlot(meal, d, slotKcal(targetKcal, meal, prefs.snacks), today);
      const c = chosen(slot);
      if (c) {
        today.add(c.recipeId);
        cuisineBy[meal][d] = recipes.find((r) => r.id === c.recipeId)!.cuisine;
      }
      return slot;
    };

    const breakfast = pick('breakfast');

    let lunch: PlanSlot;
    const prevDinner = days[d - 1]?.dinner;
    const prevRecipe = prevDinner && recipes.find((r) => r.id === chosen(prevDinner).recipeId);
    if (prefs.mealPrep && prevRecipe && prevRecipe.meals.includes('lunch')) {
      // Meal prep: yesterday's dinner comes back as today's lunch (plus 2 fresh alternates).
      const kcal = slotKcal(targetKcal, 'lunch', prefs.snacks);
      today.add(prevRecipe.id);
      const alts = makeSlot('lunch', d, kcal, new Set([...today]));
      lunch = {
        options: [
          { recipeId: prevRecipe.id, servings: bestServings(prevRecipe, kcal), leftover: true },
          ...alts.options.slice(0, OPTIONS - 1),
        ],
        selected: 0,
      };
      cuisineBy.lunch[d] = prevRecipe.cuisine;
    } else {
      lunch = pick('lunch');
    }

    const dinner = pick('dinner');
    const snacks = Array.from({ length: prefs.snacks }, () => pick('snack'));
    used[d] = today;
    days.push({ breakfast, lunch, dinner, snacks });
  }

  const plan: WeekPlan = { seed, startDate, targetKcal, days };
  return balancePortions(plan, recipes);
}

/**
 * Nudge portions (within the allowed serving steps) so each day lands as close to the target as
 * the library allows. Greedy: repeatedly apply the single step change that most reduces the error.
 */
export function balancePortions(plan: WeekPlan, recipes: readonly Recipe[]): WeekPlan {
  const index = indexRecipes(recipes);
  const days = plan.days.map((day) => {
    const d: PlanDay = {
      breakfast: { ...day.breakfast, options: [...day.breakfast.options] },
      lunch: { ...day.lunch, options: [...day.lunch.options] },
      dinner: { ...day.dinner, options: [...day.dinner.options] },
      snacks: day.snacks.map((s) => ({ ...s, options: [...s.options] })),
    };
    const slots = [d.breakfast, d.lunch, d.dinner, ...d.snacks];
    for (let iter = 0; iter < 8; iter++) {
      const err = dayTotals(d, index).kcal - plan.targetKcal;
      if (Math.abs(err) <= plan.targetKcal * 0.03) break;
      let best: { slot: PlanSlot; servings: number; gain: number } | undefined;
      for (const slot of slots) {
        const c = slot.options[slot.selected];
        const r = index.get(c.recipeId);
        if (!r) continue;
        const i = SERVING_STEPS.indexOf(c.servings as (typeof SERVING_STEPS)[number]);
        for (const j of [i - 1, i + 1]) {
          if (j < 0 || j >= SERVING_STEPS.length) continue;
          const delta = (SERVING_STEPS[j] - c.servings) * r.perServing.kcal;
          const gain = Math.abs(err) - Math.abs(err + delta);
          if (gain > 0 && (!best || gain > best.gain))
            best = { slot, servings: SERVING_STEPS[j], gain };
        }
      }
      if (!best) break;
      best.slot.options[best.slot.selected] = {
        ...best.slot.options[best.slot.selected],
        servings: best.servings,
      };
    }
    return d;
  });
  return { ...plan, days };
}
