import type { Allergen, Cuisine, Diet } from '../../data/types';

export type Dislike =
  'cilantro' | 'mushroom' | 'tofu' | 'eggplant' | 'coconut' | 'pork' | 'beef' | 'spicy' | 'seafood';

export const DISLIKES: readonly Dislike[] = [
  'cilantro',
  'mushroom',
  'tofu',
  'eggplant',
  'coconut',
  'pork',
  'beef',
  'spicy',
  'seafood',
];

export type SpiceTolerance = 'mild' | 'medium' | 'hot';
export type Skill = 'beginner' | 'comfortable' | 'adventurous';

/** Answers to the preference quiz. */
export interface Prefs {
  diet: Diet;
  allergens: Allergen[];
  dislikes: Dislike[];
  cuisines: Cuisine[];
  spice: SpiceTolerance;
  /** Weeknight cooking limit in minutes; null = no limit. */
  maxTime: 15 | 30 | 45 | null;
  skill: Skill;
  budget: 1 | 2 | 3;
  snacks: 0 | 1 | 2;
  mealPrep: boolean;
}

export const DEFAULT_PREFS: Prefs = {
  diet: 'omnivore',
  allergens: [],
  dislikes: [],
  cuisines: [],
  spice: 'medium',
  maxTime: 30,
  skill: 'comfortable',
  budget: 2,
  snacks: 1,
  mealPrep: false,
};

export const SERVING_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;
export type ServingStep = (typeof SERVING_STEPS)[number];

export interface SlotChoice {
  recipeId: string;
  servings: number;
  /** Set when this is a meal-prep leftover of the previous day's dinner. */
  leftover?: boolean;
}

/** One cell: the chosen recipe plus alternates (≥ 3 options for breakfast/lunch/dinner). */
export interface PlanSlot {
  options: SlotChoice[];
  selected: number;
}

export interface PlanDay {
  breakfast: PlanSlot;
  lunch: PlanSlot;
  dinner: PlanSlot;
  /** 0–2 snack slots, per the quiz. */
  snacks: PlanSlot[];
}

export interface WeekPlan {
  seed: number;
  startDate: string;
  targetKcal: number;
  days: PlanDay[];
}
