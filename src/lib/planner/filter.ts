import type { Allergen, Diet, Meal, Recipe } from '../../data/types';

/** Diet is a hard filter: never violated. */
export function fitsDiet(recipe: Recipe, diet: Diet): boolean {
  switch (diet) {
    case 'omnivore':
      return true;
    case 'pescatarian':
      return recipe.diet.pescatarian;
    case 'vegetarian':
      return recipe.diet.vegetarian;
    case 'vegan':
      return recipe.diet.vegan;
  }
}

/** Allergies are a hard filter: never violated. */
export const avoidsAllergens = (recipe: Recipe, avoid: readonly Allergen[]): boolean =>
  !recipe.allergens.some((a) => avoid.includes(a));

export function isEligible(
  recipe: Recipe,
  diet: Diet,
  avoid: readonly Allergen[],
  meal?: Meal,
): boolean {
  return (
    fitsDiet(recipe, diet) &&
    avoidsAllergens(recipe, avoid) &&
    (meal === undefined || recipe.meals.includes(meal))
  );
}

export const eligibleRecipes = (
  recipes: readonly Recipe[],
  diet: Diet,
  avoid: readonly Allergen[],
  meal?: Meal,
): Recipe[] => recipes.filter((r) => isEligible(r, diet, avoid, meal));
