import { useMemo, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { GripVertical, Plus, Search } from 'lucide-react';
import { CuisineBadge } from '../../components/CuisineBadge';
import { SegmentedControl } from '../../components/SegmentedControl';
import { cx } from '../../components/cx';
import { MEAL_LABEL } from '../../data/labels';
import type { Meal, Recipe } from '../../data/types';
import { eligibleRecipes } from '../../lib/planner/filter';
import { scoreRecipe, slotKcal } from '../../lib/planner/score';
import type { Prefs } from '../../lib/planner/types';

type Filter = Meal | 'all';

/** Diet/allergen-safe recipes ranked by quiz score for the chosen meal. */
export function rankSuggestions(
  recipes: readonly Recipe[],
  prefs: Prefs,
  target: number,
  filter: Filter,
): Recipe[] {
  const meal = filter === 'all' ? undefined : filter;
  return eligibleRecipes(recipes, prefs.diet, prefs.allergens, meal)
    .map((r) => {
      const m = meal ?? r.meals[0];
      return { r, s: scoreRecipe(r, prefs, slotKcal(target, m, prefs.snacks || 1)).total };
    })
    .sort((a, b) => b.s - a.s)
    .map((x) => x.r);
}

function Suggestion({
  recipe,
  draggable,
  onAdd,
}: {
  recipe: Recipe;
  draggable: boolean;
  onAdd: (r: Recipe) => void;
}) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({
    id: `sugg|${recipe.id}`,
    data: { type: 'suggestion', recipeId: recipe.id },
    disabled: !draggable,
  });
  return (
    <li
      ref={setNodeRef}
      className={cx(
        'flex items-center gap-2 rounded-[14px] bg-card p-2.5 shadow-card',
        isDragging && 'opacity-30',
      )}
    >
      {draggable && (
        <button
          type="button"
          {...listeners}
          {...attributes}
          aria-label={`Drag ${recipe.name} into the plan`}
          className="flex h-11 w-6 shrink-0 cursor-grab touch-none items-center justify-center text-text-2"
        >
          <GripVertical size={18} />
        </button>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold">{recipe.name}</p>
        <div className="mt-0.5 flex items-center gap-2 text-[12px] text-text-2">
          <CuisineBadge cuisine={recipe.cuisine} />
          <span className="tabular">{recipe.perServing.kcal} kcal</span>
          <span>{recipe.timeMin} min</span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => onAdd(recipe)}
        aria-label={`Add ${recipe.name} to a day`}
        className="press flex size-11 shrink-0 items-center justify-center rounded-full bg-blue/10 text-blue-text hover:bg-blue/20"
      >
        <Plus size={20} />
      </button>
    </li>
  );
}

export function SuggestionsTray({
  recipes,
  prefs,
  target,
  draggable,
  onAdd,
}: {
  recipes: readonly Recipe[];
  prefs: Prefs;
  target: number;
  draggable: boolean;
  onAdd: (r: Recipe) => void;
}) {
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const ranked = rankSuggestions(recipes, prefs, target, filter);
    const needle = q.trim().toLowerCase();
    return needle
      ? ranked.filter((r) =>
          `${r.name} ${r.cuisine} ${r.tags.join(' ')}`.toLowerCase().includes(needle),
        )
      : ranked;
  }, [recipes, prefs, target, filter, q]);

  const meals: Filter[] = [
    'all',
    'breakfast',
    'lunch',
    'dinner',
    ...(prefs.snacks ? ['snack' as const] : []),
  ];

  return (
    <div className="flex h-full flex-col gap-3">
      <SegmentedControl<Filter>
        label="Filter suggestions by meal"
        size="sm"
        block
        value={filter}
        onChange={setFilter}
        options={meals.map((m) => ({
          value: m,
          label: m === 'all' ? 'All' : MEAL_LABEL[m].replace('Breakfast', 'Bkfst'),
          ariaLabel: m === 'all' ? 'All meals' : MEAL_LABEL[m],
        }))}
      />
      <label className="flex min-h-11 items-center gap-2 rounded-control border border-separator bg-card px-3">
        <Search size={16} className="text-text-2" aria-hidden />
        <span className="sr-only">Search recipes</span>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search recipes"
          className="w-full bg-transparent text-[15px] outline-none"
        />
      </label>
      <p className="text-[12px] text-text-2">
        {list.length} recipes fit your diet and allergies, best matches first.
        {draggable && ' Drag one onto a matching meal, or tap +.'}
      </p>
      <ul className="-mx-1 flex-1 space-y-2 overflow-y-auto px-1 pb-2">
        {list.map((r) => (
          <Suggestion key={r.id} recipe={r} draggable={draggable} onAdd={onAdd} />
        ))}
        {!list.length && (
          <li className="py-6 text-center text-text-2">No recipes match that search.</li>
        )}
      </ul>
    </div>
  );
}
