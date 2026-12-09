import type { KeyboardEvent, ReactNode } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import { MEAL_LABEL } from '../../data/labels';
import type { Meal } from '../../data/types';
import { cx } from '../../components/cx';
import { addDays, formatShortDate, todayIso, weekdayShort } from '../../lib/dates';
import { chosen, dayTotals, totalStatus, type RecipeIndex } from '../../lib/planner/plan';
import type { PlanDay, WeekPlan } from '../../lib/planner/types';
import { MealCard } from './MealCard';
import type { CellRef } from './RecipeSheet';

export const cellId = (day: number, meal: Meal) => `cell|${day}|${meal}`;

const STATUS_CLASS = {
  good: 'text-green-text',
  near: 'text-orange-text',
  off: 'text-red-text',
} as const;
const STATUS_BAR = { good: 'bg-green', near: 'bg-orange', off: 'bg-red' } as const;
const STATUS_WORD = {
  good: 'on target',
  near: 'a bit off target',
  off: 'far from target',
} as const;

function Cell({
  day,
  meal,
  label,
  shaking,
  onOpen,
  children,
}: {
  day: number;
  meal: Meal;
  label: string;
  shaking: boolean;
  onOpen: () => void;
  children: ReactNode;
}) {
  const id = cellId(day, meal);
  const drop = useDroppable({ id, data: { day, meal } });
  const drag = useDraggable({ id, data: { type: 'cell', day, meal } });
  const activeMeal = (drop.active?.data.current as { meal?: Meal } | undefined)?.meal;
  const compatible =
    !drop.active || drop.active.data.current?.type === 'suggestion' || activeMeal === meal;

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onOpen();
    } else drag.listeners?.onKeyDown?.(e);
  };

  return (
    <div
      ref={(el) => {
        drop.setNodeRef(el);
        drag.setNodeRef(el);
      }}
      {...drag.attributes}
      {...drag.listeners}
      onKeyDown={onKeyDown}
      onClick={onOpen}
      aria-label={label}
      aria-roledescription="meal card. Press Space to pick up, arrow keys to move, Space to drop. Enter opens the recipe."
      className={cx(
        'press h-[116px] cursor-grab touch-manipulation rounded-[14px] outline-offset-2 active:cursor-grabbing',
        drag.isDragging && 'opacity-30',
        drop.isOver && compatible && 'ring-2 ring-blue',
        drop.isOver && !compatible && 'ring-2 ring-red',
        drop.active && !compatible && !drag.isDragging && 'opacity-50',
        shaking && 'animate-shake',
      )}
    >
      {children}
    </div>
  );
}

interface GridProps {
  plan: WeekPlan;
  index: RecipeIndex;
  targetKcal: number;
  meals: Meal[];
  shake: string | null;
  onOpen: (cell: CellRef) => void;
}

function cellContent(day: PlanDay, meal: Meal, index: RecipeIndex) {
  if (meal === 'snack') {
    return (
      <div className="flex h-full flex-col gap-1">
        {day.snacks.map((s, i) => {
          const c = chosen(s);
          const r = index.get(c.recipeId);
          return r ? (
            <div key={i} className="min-h-0 flex-1">
              <MealCard recipe={r} servings={c.servings} compact />
            </div>
          ) : null;
        })}
      </div>
    );
  }
  const c = chosen(day[meal]);
  const r = index.get(c.recipeId);
  return r ? <MealCard recipe={r} servings={c.servings} leftover={c.leftover} /> : null;
}

function cellLabel(day: PlanDay, meal: Meal, index: RecipeIndex, date: string) {
  const slots = meal === 'snack' ? day.snacks : [day[meal]];
  const names = slots.map((s) => {
    const c = chosen(s);
    const r = index.get(c.recipeId);
    return r ? `${r.name}, ${Math.round(r.perServing.kcal * c.servings)} kcal` : '';
  });
  return `${weekdayShort(date)} ${MEAL_LABEL[meal]}: ${names.join('; ')}`;
}

/**
 * 7 days × meal rows. Desktop: a grid with row labels. Phones: one swipeable column per day with
 * scroll-snap. Every cell is both draggable and a drop target.
 */
export function PlanGrid({ plan, index, targetKcal, meals, shake, onOpen }: GridProps) {
  const today = todayIso();
  return (
    <div className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-[76px_repeat(7,minmax(0,1fr))] md:gap-2 md:overflow-visible md:px-0">
      {/* row labels (desktop) */}
      <div className="hidden md:flex md:flex-col md:gap-2" aria-hidden>
        <div className="h-12" />
        {meals.map((m) => (
          <div
            key={m}
            className="flex h-[116px] items-center text-[13px] font-semibold text-text-2"
          >
            {MEAL_LABEL[m]}
          </div>
        ))}
        <div className="flex h-14 items-center text-[13px] font-semibold text-text-2">Total</div>
      </div>

      {plan.days.map((day, d) => {
        const date = addDays(plan.startDate, d);
        const totals = dayTotals(day, index);
        const status = totalStatus(totals.kcal, targetKcal);
        const isToday = date === today;
        return (
          <section
            key={d}
            aria-label={`${weekdayShort(date)} ${formatShortDate(date)}`}
            className="flex w-[74vw] max-w-[300px] shrink-0 snap-start flex-col gap-2 md:w-auto md:max-w-none"
          >
            <header
              className={cx(
                'flex h-12 flex-col justify-center rounded-control px-2 text-center',
                isToday ? 'bg-blue text-white' : 'bg-fill',
              )}
            >
              <span className="text-[13px] font-semibold">{weekdayShort(date)}</span>
              <span className={cx('text-[12px]', isToday ? 'text-white/85' : 'text-text-2')}>
                {isToday ? 'Today' : formatShortDate(date)}
              </span>
            </header>
            {meals.map((m) => (
              <div key={m}>
                <p className="mb-1 text-[12px] font-semibold text-text-2 md:hidden">
                  {MEAL_LABEL[m]}
                </p>
                <Cell
                  day={d}
                  meal={m}
                  label={cellLabel(day, m, index, date)}
                  shaking={shake === cellId(d, m)}
                  onOpen={() => onOpen({ day: d, meal: m, snackIndex: 0 })}
                >
                  {cellContent(day, m, index)}
                </Cell>
              </div>
            ))}
            <div
              className="flex h-14 flex-col justify-center rounded-control bg-card px-2.5 shadow-card"
              aria-label={`Day total ${Math.round(totals.kcal)} of ${targetKcal} kcal, ${STATUS_WORD[status]}`}
            >
              <p className={cx('tabular text-[14px] font-bold', STATUS_CLASS[status])}>
                {Math.round(totals.kcal).toLocaleString()}
                <span className="font-normal text-text-2"> / {targetKcal.toLocaleString()}</span>
              </p>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-fill" aria-hidden>
                <div
                  className={cx('h-full rounded-full', STATUS_BAR[status])}
                  style={{ width: `${Math.min(100, (totals.kcal / targetKcal) * 100)}%` }}
                />
              </div>
              <p className="tabular mt-0.5 text-[11px] text-text-2">
                P {Math.round(totals.protein)} g
              </p>
            </div>
          </section>
        );
      })}
    </div>
  );
}
