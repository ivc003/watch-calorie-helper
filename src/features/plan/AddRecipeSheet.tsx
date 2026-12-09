import { useState } from 'react';
import { useStore } from '../../app/store';
import { Button } from '../../components/Button';
import { SegmentedControl } from '../../components/SegmentedControl';
import { Sheet } from '../../components/Sheet';
import { MEAL_LABEL } from '../../data/labels';
import type { Meal, Recipe } from '../../data/types';
import { addDays, formatShortDate, weekdayShort } from '../../lib/dates';
import { placeRecipe } from '../../lib/planner/plan';
import { bestServings, slotKcal } from '../../lib/planner/score';
import { RecipeDetails } from './RecipeDetails';

/** Tap-to-add alternative to dragging a suggestion: pick the meal and day, then add. */
export function AddRecipeSheet({
  recipe,
  target,
  onClose,
}: {
  recipe: Recipe | null;
  target: number;
  onClose: () => void;
}) {
  const plan = useStore((s) => s.plan);
  const prefs = useStore((s) => s.prefs);
  const setPlan = useStore((s) => s.setPlan);
  const meals = (recipe?.meals ?? []).filter((m) => m !== 'snack' || prefs.snacks > 0);
  const [meal, setMeal] = useState<Meal | undefined>(undefined);
  const [day, setDay] = useState(0);
  if (!recipe || !plan) return null;
  const m = meal && meals.includes(meal) ? meal : meals[0];
  const servings = m ? bestServings(recipe, slotKcal(target, m, prefs.snacks)) : 1;

  return (
    <Sheet
      open
      onClose={onClose}
      wide
      title={recipe.name}
      footer={
        m ? (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {meals.length > 1 && (
              <SegmentedControl<Meal>
                label="Meal"
                size="sm"
                value={m}
                onChange={setMeal}
                options={meals.map((x) => ({ value: x, label: MEAL_LABEL[x] }))}
              />
            )}
            <label className="sr-only" htmlFor="add-day">
              Day
            </label>
            <select
              id="add-day"
              value={day}
              onChange={(e) => setDay(Number(e.target.value))}
              className="min-h-11 rounded-control border border-separator bg-card px-3 text-[15px]"
            >
              {plan.days.map((_, d) => {
                const dd = addDays(plan.startDate, d);
                return (
                  <option key={d} value={d}>
                    {weekdayShort(dd)} {formatShortDate(dd)}
                  </option>
                );
              })}
            </select>
            <Button
              className="sm:ml-auto"
              onClick={() => {
                setPlan(placeRecipe(plan, day, m, { recipeId: recipe.id, servings }), true);
                onClose();
              }}
            >
              Add to {MEAL_LABEL[m].toLowerCase()}
            </Button>
          </div>
        ) : (
          <p className="text-text-2">Turn on snacks in your quiz answers to add snack recipes.</p>
        )
      }
    >
      <RecipeDetails recipe={recipe} servings={servings} />
    </Sheet>
  );
}
