import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALLERGENS, DIETS, type Allergen, type RecipeLibrary } from '../src/data/types';
import { eligibleRecipes } from '../src/lib/planner/filter';

const lib = JSON.parse(
  readFileSync(new URL('../public/data/recipes.json', import.meta.url), 'utf8'),
) as RecipeLibrary;
const recipes = lib.recipes;

describe('recipe library', () => {
  it('has about 52 recipes from USDA FDC with attribution', () => {
    expect(recipes.length).toBeGreaterThanOrEqual(52);
    expect(lib.source).toMatchObject({ name: 'USDA FoodData Central', license: 'CC0 1.0' });
  });

  it('has unique ids and valid per-serving nutrition', () => {
    expect(new Set(recipes.map((r) => r.id)).size).toBe(recipes.length);
    for (const r of recipes) {
      const snackOnly = r.meals.length === 1 && r.meals[0] === 'snack';
      expect(r.perServing.kcal, r.id).toBeGreaterThanOrEqual(50);
      expect(r.perServing.kcal, r.id).toBeLessThanOrEqual(snackOnly ? 400 : 1100);
      expect(r.steps.length, r.id).toBeGreaterThan(0);
      for (const i of r.ingredients) expect(i.fdcId, `${r.id}/${i.name}`).toBeGreaterThan(0);
    }
  });

  it('meets the per-slot and per-cuisine minimums (SPEC §4)', () => {
    const count = (meal: string, cuisine?: string) =>
      recipes.filter((r) => r.meals.includes(meal as never) && (!cuisine || r.cuisine === cuisine))
        .length;
    const minimums: Record<string, [number, number, number, number]> = {
      // total, chinese, thai, indian
      breakfast: [13, 2, 2, 3],
      lunch: [14, 3, 3, 3],
      dinner: [15, 3, 3, 3],
      snack: [10, 2, 1, 2],
    };
    for (const [meal, [total, zh, th, ind]] of Object.entries(minimums)) {
      expect(count(meal), meal).toBeGreaterThanOrEqual(total);
      expect(count(meal, 'chinese'), `${meal} chinese`).toBeGreaterThanOrEqual(zh);
      expect(count(meal, 'thai'), `${meal} thai`).toBeGreaterThanOrEqual(th);
      expect(count(meal, 'indian'), `${meal} indian`).toBeGreaterThanOrEqual(ind);
    }
  });

  it('derives diet flags consistently (vegan ⊂ vegetarian ⊂ pescatarian)', () => {
    for (const r of recipes) {
      if (r.diet.vegan) expect(r.diet.vegetarian, r.id).toBe(true);
      if (r.diet.vegetarian) expect(r.diet.pescatarian, r.id).toBe(true);
      if (r.diet.vegan) expect(r.allergens, r.id).not.toContain('dairy');
      if (r.diet.vegan) expect(r.allergens, r.id).not.toContain('egg');
    }
  });
});

describe('coverage: every diet × single allergen exclusion (SPEC §4)', () => {
  const exclusions: (Allergen | null)[] = [null, ...ALLERGENS];
  for (const diet of DIETS) {
    for (const ex of exclusions) {
      const avoid = ex ? [ex] : [];
      it(`${diet}, avoiding ${ex ?? 'nothing'}: ≥3 breakfast/lunch/dinner, ≥2 snacks`, () => {
        for (const meal of ['breakfast', 'lunch', 'dinner'] as const) {
          expect(eligibleRecipes(recipes, diet, avoid, meal).length, meal).toBeGreaterThanOrEqual(
            3,
          );
        }
        expect(eligibleRecipes(recipes, diet, avoid, 'snack').length).toBeGreaterThanOrEqual(2);
      });
    }
  }
});
