import { useId } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { useStore } from '../../app/store';
import { SegmentedControl } from '../../components/SegmentedControl';
import { Sheet } from '../../components/Sheet';
import { MEAL_LABEL } from '../../data/labels';
import type { Meal } from '../../data/types';
import { addDays, formatShortDate, weekdayShort } from '../../lib/dates';
import { selectOption, swapCells, type RecipeIndex } from '../../lib/planner/plan';
import { RecipeDetails, servingsLabel } from './RecipeDetails';

export interface CellRef {
  day: number;
  meal: Meal;
  snackIndex?: number;
}

const short = (name: string) => (name.length > 22 ? `${name.slice(0, 20)}…` : name);

/** Recipe sheet for one plan cell: switch between its 3 options, read the recipe, or move it. */
export function RecipeSheet({
  cell,
  index,
  onClose,
  onCell,
}: {
  cell: CellRef | null;
  index: RecipeIndex;
  onClose: () => void;
  onCell: (cell: CellRef) => void;
}) {
  const plan = useStore((s) => s.plan);
  const setPlan = useStore((s) => s.setPlan);
  const moveId = useId();
  if (!cell || !plan) return null;

  const day = plan.days[cell.day];
  const slot = cell.meal === 'snack' ? day.snacks[cell.snackIndex ?? 0] : day[cell.meal];
  if (!slot) return null;
  const choice = slot.options[slot.selected];
  const recipe = index.get(choice.recipeId);
  if (!recipe) return null;
  const date = addDays(plan.startDate, cell.day);

  return (
    <Sheet
      open
      onClose={onClose}
      wide
      title={
        <>
          <span className="block text-[13px] font-medium text-text-2">
            {MEAL_LABEL[cell.meal]} · {weekdayShort(date)} {formatShortDate(date)}
          </span>
          {recipe.name}
        </>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label
            htmlFor={moveId}
            className="inline-flex items-center gap-2 text-[15px] text-text-2"
          >
            <ArrowRightLeft size={16} aria-hidden /> Move to…
          </label>
          <select
            id={moveId}
            value={cell.day}
            onChange={(e) => {
              const to = Number(e.target.value);
              setPlan(swapCells(plan, cell.meal, cell.day, to), true);
              onClose();
            }}
            className="min-h-11 flex-1 rounded-control border border-separator bg-card px-3 text-[15px] sm:flex-none"
          >
            {plan.days.map((_, d) => {
              const dd = addDays(plan.startDate, d);
              return (
                <option key={d} value={d}>
                  {d === cell.day ? 'Keep on ' : 'Swap with '}
                  {weekdayShort(dd)} {formatShortDate(dd)}
                </option>
              );
            })}
          </select>
        </div>
      }
    >
      {cell.meal === 'snack' && day.snacks.length > 1 && (
        <SegmentedControl<number>
          label="Which snack"
          size="sm"
          className="mb-4"
          value={cell.snackIndex ?? 0}
          onChange={(i) => onCell({ ...cell, snackIndex: i })}
          options={day.snacks.map((_, i) => ({ value: i, label: `Snack ${i + 1}` }))}
        />
      )}
      <div className="mb-5">
        <p className="mb-2 text-[13px] font-medium text-text-2">
          {slot.options.length} options for this {MEAL_LABEL[cell.meal].toLowerCase()}
        </p>
        <SegmentedControl<number>
          label="Recipe options"
          size="sm"
          block
          value={slot.selected}
          onChange={(i) =>
            setPlan(selectOption(plan, cell.day, cell.meal, i, cell.snackIndex), true)
          }
          options={slot.options.map((o, i) => ({
            value: i,
            label: short(index.get(o.recipeId)?.name ?? o.recipeId),
            ariaLabel: `Option ${i + 1}: ${index.get(o.recipeId)?.name}`,
          }))}
        />
        <p className="mt-2 text-[13px] text-text-2">
          Your portion:{' '}
          <span className="font-semibold text-text">{servingsLabel(choice.servings)}</span>
          {choice.leftover && ' · leftovers from yesterday’s dinner'}
        </p>
      </div>
      <RecipeDetails recipe={recipe} servings={choice.servings} />
    </Sheet>
  );
}
