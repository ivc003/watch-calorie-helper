import type { Meal, Nutrition, Recipe } from '../../data/types';
import type { PlanDay, PlanSlot, SlotChoice, WeekPlan } from './types';

export const ZERO: Nutrition = {
  kcal: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
  fiber: 0,
  sugar: 0,
  sodium: 0,
};

export type RecipeIndex = ReadonlyMap<string, Recipe>;

export const indexRecipes = (recipes: readonly Recipe[]): Map<string, Recipe> =>
  new Map(recipes.map((r) => [r.id, r]));

export const chosen = (slot: PlanSlot): SlotChoice =>
  slot.options[slot.selected] ?? slot.options[0];

export function scaled(n: Nutrition, servings: number): Nutrition {
  const out = { ...ZERO };
  for (const k of Object.keys(out) as (keyof Nutrition)[]) out[k] = n[k] * servings;
  return out;
}

export function add(a: Nutrition, b: Nutrition): Nutrition {
  const out = { ...ZERO };
  for (const k of Object.keys(out) as (keyof Nutrition)[]) out[k] = a[k] + b[k];
  return out;
}

export function choiceNutrition(c: SlotChoice, index: RecipeIndex): Nutrition {
  const r = index.get(c.recipeId);
  return r ? scaled(r.perServing, c.servings) : { ...ZERO };
}

/** The slots of a day in display order, with their meal. */
export function daySlots(day: PlanDay): { meal: Meal; slot: PlanSlot; snackIndex?: number }[] {
  return [
    { meal: 'breakfast', slot: day.breakfast },
    { meal: 'lunch', slot: day.lunch },
    { meal: 'dinner', slot: day.dinner },
    ...day.snacks.map((slot, snackIndex) => ({ meal: 'snack' as Meal, slot, snackIndex })),
  ];
}

export function dayTotals(day: PlanDay, index: RecipeIndex): Nutrition {
  return daySlots(day).reduce((acc, { slot }) => add(acc, choiceNutrition(chosen(slot), index)), {
    ...ZERO,
  });
}

export function mealTotals(day: PlanDay, index: RecipeIndex): Record<Meal, number> {
  const out: Record<Meal, number> = { breakfast: 0, lunch: 0, dinner: 0, snack: 0 };
  for (const { meal, slot } of daySlots(day))
    out[meal] += choiceNutrition(chosen(slot), index).kcal;
  return out;
}

export type TotalStatus = 'good' | 'near' | 'off';

/** Within ±10% = good (green), ±20% = near (amber), otherwise off (red). */
export function totalStatus(kcal: number, target: number): TotalStatus {
  const d = Math.abs(kcal - target) / target;
  return d <= 0.1 ? 'good' : d <= 0.2 ? 'near' : 'off';
}

// ----------------------------------------------------------------- edits (immutable)

const cloneDay = (d: PlanDay): PlanDay => ({ ...d, snacks: [...d.snacks] });

/** Swap two days' cells within the same meal row. Leftover flags are cleared on moved cells. */
export function swapCells(plan: WeekPlan, meal: Meal, a: number, b: number): WeekPlan {
  if (a === b) return plan;
  const days = plan.days.map(cloneDay);
  const unflag = (s: PlanSlot): PlanSlot => ({
    ...s,
    options: s.options.map(({ leftover: _l, ...o }) => o), // eslint-disable-line @typescript-eslint/no-unused-vars
  });
  if (meal === 'snack') {
    [days[a].snacks, days[b].snacks] = [days[b].snacks, days[a].snacks];
  } else {
    const sa = days[a][meal];
    days[a][meal] = unflag(days[b][meal]);
    days[b][meal] = unflag(sa);
  }
  return { ...plan, days };
}

function getSlot(day: PlanDay, meal: Meal, snackIndex = 0): PlanSlot | undefined {
  return meal === 'snack' ? day.snacks[snackIndex] : day[meal];
}

function setSlot(day: PlanDay, meal: Meal, slot: PlanSlot, snackIndex = 0) {
  if (meal === 'snack') day.snacks[snackIndex] = slot;
  else day[meal] = slot;
}

/** Pick option `selected` for one cell. */
export function selectOption(
  plan: WeekPlan,
  dayIdx: number,
  meal: Meal,
  selected: number,
  snackIndex = 0,
): WeekPlan {
  const days = plan.days.map(cloneDay);
  const slot = getSlot(days[dayIdx], meal, snackIndex);
  if (!slot) return plan;
  setSlot(days[dayIdx], meal, { ...slot, selected }, snackIndex);
  return { ...plan, days };
}

/** Drop a recipe into a cell: it becomes the chosen option, keeping up to 2 previous options. */
export function placeRecipe(
  plan: WeekPlan,
  dayIdx: number,
  meal: Meal,
  choice: SlotChoice,
  snackIndex = 0,
): WeekPlan {
  const days = plan.days.map(cloneDay);
  const slot = getSlot(days[dayIdx], meal, snackIndex);
  const rest = (slot?.options ?? []).filter((o) => o.recipeId !== choice.recipeId);
  const options = [choice, ...(slot ? [chosen(slot), ...rest] : rest)]
    .filter((o, i, arr) => arr.findIndex((x) => x.recipeId === o.recipeId) === i)
    .slice(0, 3);
  if (meal === 'snack' && !days[dayIdx].snacks.length)
    days[dayIdx].snacks.push({ options, selected: 0 });
  else setSlot(days[dayIdx], meal, { options, selected: 0 }, snackIndex);
  return { ...plan, days };
}
