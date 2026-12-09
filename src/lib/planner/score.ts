import type { Meal, Recipe } from '../../data/types';
import { SERVING_STEPS, type Dislike, type Prefs } from './types';

/** Share of daily calories per meal (SPEC §7). Snacks share 10% between them. */
export const MEAL_SPLIT = { breakfast: 0.25, lunch: 0.35, dinner: 0.3, snack: 0.1 } as const;

/** Calories for one slot. Without snacks, B/L/D are scaled up proportionally to fill 100%. */
export function slotKcal(target: number, meal: Meal, snacks: number): number {
  if (meal === 'snack') return snacks ? (target * MEAL_SPLIT.snack) / snacks : 0;
  const share = snacks ? MEAL_SPLIT[meal] : MEAL_SPLIT[meal] / (1 - MEAL_SPLIT.snack);
  return target * share;
}

/** Portion from {0.5 … 2} that lands closest to the slot's calories. */
export function bestServings(recipe: Recipe, kcal: number): number {
  let best: number = SERVING_STEPS[0];
  for (const s of SERVING_STEPS) {
    if (
      Math.abs(recipe.perServing.kcal * s - kcal) < Math.abs(recipe.perServing.kcal * best - kcal)
    )
      best = s;
  }
  return best;
}

export function dislikeHits(recipe: Recipe, dislikes: readonly Dislike[]): Dislike[] {
  return dislikes.filter((d) => {
    if (d === 'spicy') return recipe.spice >= 3;
    if (d === 'seafood') return recipe.ingredientTags.includes('seafood');
    return recipe.ingredientTags.includes(d);
  });
}

const DIFFICULTY_RANK = { easy: 0, medium: 1, involved: 2 } as const;
const SKILL_MAX = { beginner: 0, comfortable: 1, adventurous: 2 } as const;
const SPICE_MAX = { mild: 1, medium: 2, hot: 3 } as const;

export interface ScoreParts {
  cuisine: number;
  time: number;
  skill: number;
  budget: number;
  spice: number;
  dislike: number;
  calorieFit: number;
  protein: number;
  total: number;
}

/**
 * Score = cuisine boost + time fit + skill fit + budget fit + spice fit − dislike penalty
 *       + calorie fit + protein-density bonus.
 */
export function scoreRecipe(recipe: Recipe, prefs: Prefs, kcal: number): ScoreParts {
  const cuisine = prefs.cuisines.includes(recipe.cuisine) ? 3 : 0;

  const time =
    prefs.maxTime === null
      ? 1
      : recipe.timeMin <= prefs.maxTime
        ? 1.5
        : -(recipe.timeMin - prefs.maxTime) / 10;

  const over = DIFFICULTY_RANK[recipe.difficulty] - SKILL_MAX[prefs.skill];
  const skill = over <= 0 ? 1 : -1.5 * over;

  const budget = recipe.cost <= prefs.budget ? 1 : -1.5 * (recipe.cost - prefs.budget);

  const hot = recipe.spice - SPICE_MAX[prefs.spice];
  const spice = hot <= 0 ? 0.5 : -2 * hot;

  const dislike = -6 * dislikeHits(recipe, prefs.dislikes).length;

  const scaled = recipe.perServing.kcal * bestServings(recipe, kcal);
  const calorieFit = kcal ? -3 * (Math.abs(scaled - kcal) / kcal) : 0;

  const density = recipe.perServing.kcal
    ? (recipe.perServing.protein * 4) / recipe.perServing.kcal
    : 0;
  const protein = 4 * density;

  return {
    cuisine,
    time,
    skill,
    budget,
    spice,
    dislike,
    calorieFit,
    protein,
    total: cuisine + time + skill + budget + spice + dislike + calorieFit + protein,
  };
}
