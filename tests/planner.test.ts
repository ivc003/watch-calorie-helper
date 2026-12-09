import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALLERGENS, DIETS, type RecipeLibrary } from '../src/data/types';
import { isEligible } from '../src/lib/planner/filter';
import { generatePlan } from '../src/lib/planner/generate';
import {
  chosen,
  dayTotals,
  daySlots,
  indexRecipes,
  placeRecipe,
  selectOption,
  swapCells,
  totalStatus,
} from '../src/lib/planner/plan';
import { bestServings, dislikeHits, scoreRecipe, slotKcal } from '../src/lib/planner/score';
import { DEFAULT_PREFS, SERVING_STEPS, type Prefs } from '../src/lib/planner/types';

const lib = JSON.parse(
  readFileSync(new URL('../public/data/recipes.json', import.meta.url), 'utf8'),
) as RecipeLibrary;
const recipes = lib.recipes;
const index = indexRecipes(recipes);
const byId = (id: string) => index.get(id)!;

const gen = (prefs: Partial<Prefs> = {}, target = 2000, seed = 1) =>
  generatePlan({
    recipes,
    prefs: { ...DEFAULT_PREFS, ...prefs },
    targetKcal: target,
    seed,
    startDate: '2026-12-08',
  });

describe('slot split', () => {
  it('is 25/35/30/10 with snacks', () => {
    expect(slotKcal(2000, 'breakfast', 1)).toBe(500);
    expect(slotKcal(2000, 'lunch', 1)).toBe(700);
    expect(slotKcal(2000, 'dinner', 1)).toBe(600);
    expect(slotKcal(2000, 'snack', 1)).toBe(200);
    expect(slotKcal(2000, 'snack', 2)).toBe(100);
  });
  it('redistributes proportionally with no snacks', () => {
    const total = (['breakfast', 'lunch', 'dinner'] as const).reduce(
      (s, m) => s + slotKcal(2000, m, 0),
      0,
    );
    expect(total).toBeCloseTo(2000);
    expect(slotKcal(2000, 'snack', 0)).toBe(0);
  });
});

describe('scoring', () => {
  const congee = byId('ginger-chicken-congee');
  it('picks the portion step closest to the slot', () => {
    expect(SERVING_STEPS).toContain(bestServings(congee, 500));
    expect(bestServings(congee, 500)).toBe(1.5); // 327 × 1.5 = 490
  });
  it('boosts loved cuisines and penalises dislikes', () => {
    const base = scoreRecipe(congee, DEFAULT_PREFS, 500).total;
    expect(scoreRecipe(congee, { ...DEFAULT_PREFS, cuisines: ['chinese'] }, 500).total).toBe(
      base + 3,
    );
    const mapo = byId('lighter-mapo-tofu');
    expect(dislikeHits(mapo, ['tofu', 'mushroom'])).toEqual(['tofu', 'mushroom']);
    expect(scoreRecipe(mapo, { ...DEFAULT_PREFS, dislikes: ['tofu'] }, 600).dislike).toBe(-6);
  });
  it('penalises recipes over the time, skill, budget or spice limits', () => {
    const idli = byId('idli-sambar'); // 50 min, involved
    const s = scoreRecipe(idli, { ...DEFAULT_PREFS, maxTime: 15, skill: 'beginner' }, 500);
    expect(s.time).toBeLessThan(0);
    expect(s.skill).toBeLessThan(0);
    const krapow = byId('pad-krapow-gai'); // spice 3
    expect(scoreRecipe(krapow, { ...DEFAULT_PREFS, spice: 'mild' }, 600).spice).toBe(-4);
  });
});

describe('generatePlan', () => {
  it('never violates diet or allergen filters (all diets × allergens × seeds)', () => {
    for (const diet of DIETS) {
      for (const a of [undefined, ...ALLERGENS]) {
        for (const seed of [1, 2, 3]) {
          const allergens = a ? [a] : [];
          const plan = gen({ diet, allergens, snacks: 2, mealPrep: seed === 2 }, 2000, seed);
          for (const day of plan.days) {
            for (const { meal, slot } of daySlots(day)) {
              for (const o of slot.options) {
                expect(
                  isEligible(byId(o.recipeId), diet, allergens, meal),
                  `${diet}/${a}/${o.recipeId}`,
                ).toBe(true);
              }
            }
          }
        }
      }
    }
  });

  it('has 7 days with ≥ 3 options for breakfast, lunch and dinner', () => {
    const plan = gen();
    expect(plan.days).toHaveLength(7);
    for (const day of plan.days) {
      for (const m of ['breakfast', 'lunch', 'dinner'] as const) {
        expect(day[m].options.length).toBeGreaterThanOrEqual(3);
        expect(new Set(day[m].options.map((o) => o.recipeId)).size).toBe(day[m].options.length);
      }
      expect(day.snacks).toHaveLength(1);
    }
  });

  it('is reproducible from its seed and changes with a new seed', () => {
    expect(gen({}, 2000, 9)).toEqual(gen({}, 2000, 9));
    expect(gen({}, 2000, 9)).not.toEqual(gen({}, 2000, 10));
  });

  it('does not repeat a recipe within 3 days (outside meal-prep leftovers)', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const plan = gen({ cuisines: ['thai'] }, 2000, seed);
      const ids = plan.days.map((d) =>
        daySlots(d)
          .filter((s) => !chosen(s.slot).leftover)
          .map((s) => chosen(s.slot).recipeId),
      );
      for (let d = 0; d < 7; d++) {
        const window = ids.slice(Math.max(0, d - 2), d + 1).flat();
        expect(new Set(window).size, `seed ${seed} day ${d}`).toBe(window.length);
      }
    }
  });

  it('keeps any cuisine to at most 3 days in a row per slot', () => {
    const plan = gen({ cuisines: ['indian'] }, 2000, 3);
    for (const m of ['breakfast', 'lunch', 'dinner'] as const) {
      const c = plan.days.map((d) => byId(chosen(d[m]).recipeId).cuisine);
      for (let i = 3; i < 7; i++) {
        expect(c[i] === c[i - 1] && c[i] === c[i - 2] && c[i] === c[i - 3], `${m} ${c}`).toBe(
          false,
        );
      }
    }
  });

  it('serves yesterday’s dinner as lunch when meal prep is on', () => {
    const plan = gen({ mealPrep: true }, 2000, 4);
    let leftovers = 0;
    for (let d = 1; d < 7; d++) {
      const l = chosen(plan.days[d].lunch);
      if (l.leftover) {
        leftovers++;
        expect(l.recipeId).toBe(chosen(plan.days[d - 1].dinner).recipeId);
      }
    }
    expect(leftovers).toBeGreaterThan(0);
  });

  it('prefers loved cuisines', () => {
    const plan = gen({ cuisines: ['thai'] }, 2000, 6);
    const n = plan.days
      .flatMap((d) => daySlots(d))
      .filter((s) => byId(chosen(s.slot).recipeId).cuisine === 'thai').length;
    expect(n).toBeGreaterThanOrEqual(8);
  });

  it('lands daily totals within ±10% of target for typical targets (reports actuals)', () => {
    const report: string[] = [];
    for (const target of [1500, 1800, 2200, 2600]) {
      for (const snacks of [0, 1, 2] as const) {
        const plan = gen({ snacks }, target, target + snacks);
        const totals = plan.days.map((d) => Math.round(dayTotals(d, index).kcal));
        report.push(`${target}/${snacks}: ${totals.join(' ')}`);
        for (const t of totals)
          expect(Math.abs(t - target) / target, report.at(-1)).toBeLessThanOrEqual(0.1);
      }
    }
    console.log(`daily kcal by target/snacks:\n  ${report.join('\n  ')}`);
  });
});

describe('plan edits', () => {
  const plan = gen({}, 2000, 1);
  it('swaps two days within a meal row', () => {
    const s = swapCells(plan, 'dinner', 0, 3);
    expect(chosen(s.days[0].dinner).recipeId).toBe(chosen(plan.days[3].dinner).recipeId);
    expect(chosen(s.days[3].dinner).recipeId).toBe(chosen(plan.days[0].dinner).recipeId);
    expect(s.days[0].lunch).toEqual(plan.days[0].lunch);
    expect(plan.days[0].dinner).not.toBe(s.days[0].dinner); // immutable
  });
  it('swaps snack cells', () => {
    const s = swapCells(plan, 'snack', 1, 2);
    expect(s.days[1].snacks).toEqual(plan.days[2].snacks);
  });
  it('selects an alternate option', () => {
    const s = selectOption(plan, 2, 'lunch', 2);
    expect(s.days[2].lunch.selected).toBe(2);
    expect(plan.days[2].lunch.selected).toBe(0);
  });
  it('places a dropped recipe as the chosen option, keeping 3 options', () => {
    const s = placeRecipe(plan, 0, 'breakfast', { recipeId: 'kanda-poha', servings: 1 });
    expect(chosen(s.days[0].breakfast).recipeId).toBe('kanda-poha');
    expect(s.days[0].breakfast.options).toHaveLength(3);
    expect(s.days[0].breakfast.options[1].recipeId).toBe(chosen(plan.days[0].breakfast).recipeId);
  });
  it('colors totals green / amber / red', () => {
    expect(totalStatus(2100, 2000)).toBe('good');
    expect(totalStatus(2300, 2000)).toBe('near');
    expect(totalStatus(2600, 2000)).toBe('off');
  });
});
