import { useState } from 'react';
import { ChevronRight, Cookie, Moon, Sun, Sunrise, type LucideIcon } from 'lucide-react';
import { useTargets } from '../../app/derived';
import { useStore } from '../../app/store';
import { Card, SectionTitle } from '../../components/Card';
import { CuisineBadge } from '../../components/CuisineBadge';
import { LoadState } from '../../components/LoadState';
import { MacroBar } from '../../components/MacroBar';
import { PageHeader } from '../../components/PageHeader';
import { Ring } from '../../components/Ring';
import { cx } from '../../components/cx';
import { MEAL_LABEL } from '../../data/labels';
import type { Meal } from '../../data/types';
import { useRecipes } from '../../data/useRecipes';
import { addDays, daysBetween, formatShortDate, todayIso, weekdayShort } from '../../lib/dates';
import { choiceNutrition, chosen, dayTotals, daySlots, mealTotals } from '../../lib/planner/plan';
import { RecipeSheet, type CellRef } from '../plan/RecipeSheet';

const MEAL_META: Record<Meal, { icon: LucideIcon; time: string; color: string }> = {
  breakfast: { icon: Sunrise, time: '8:00 AM', color: '#FF9F0A' },
  lunch: { icon: Sun, time: '12:30 PM', color: '#30B0C7' },
  snack: { icon: Cookie, time: '3:30 PM', color: '#AF52DE' },
  dinner: { icon: Moon, time: '7:00 PM', color: '#5E5CE6' },
};
const ORDER: Meal[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export function TodayPage() {
  const recipes = useRecipes();
  const plan = useStore((s) => s.plan);
  const targets = useTargets();
  const today = todayIso();
  const initial = plan ? Math.min(6, Math.max(0, daysBetween(plan.startDate, today))) : 0;
  const [dayIdx, setDayIdx] = useState(initial);
  const [open, setOpen] = useState<CellRef | null>(null);

  if (recipes.status !== 'ready' || !plan) {
    return (
      <>
        <PageHeader title="Today" />
        <LoadState state={recipes} />
      </>
    );
  }
  const { index } = recipes;
  const day = plan.days[dayIdx];
  const date = addDays(plan.startDate, dayIdx);
  const totals = dayTotals(day, index);
  const byMeal = mealTotals(day, index);
  const m = targets.macros;
  const kcalLeft = targets.kcal - totals.kcal;

  const slots = daySlots(day).sort((a, b) => ORDER.indexOf(a.meal) - ORDER.indexOf(b.meal));
  const stacked = ORDER.filter((x) => byMeal[x] > 0);
  const sumMeals = stacked.reduce((s, x) => s + byMeal[x], 0);

  return (
    <>
      <PageHeader
        title={date === today ? 'Today' : weekdayShort(date)}
        subtitle={`${weekdayShort(date)}, ${formatShortDate(date)} · your planned meals`}
      />

      {/* date switcher */}
      <div
        role="tablist"
        aria-label="Day of the plan"
        className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0"
      >
        {plan.days.map((_, d) => {
          const dd = addDays(plan.startDate, d);
          const sel = d === dayIdx;
          return (
            <button
              key={d}
              role="tab"
              aria-selected={sel}
              onClick={() => setDayIdx(d)}
              className={cx(
                'press flex min-h-14 min-w-14 flex-1 flex-col items-center justify-center rounded-control px-2',
                sel
                  ? 'bg-blue text-white shadow-card'
                  : 'bg-card text-text shadow-card hover:bg-fill',
              )}
            >
              <span
                className={cx('text-[12px] font-medium', sel ? 'text-white/85' : 'text-text-2')}
              >
                {weekdayShort(dd)}
              </span>
              <span className="tabular text-[17px] font-bold">{Number(dd.slice(8))}</span>
              {dd === today && (
                <span
                  className={cx('mt-0.5 size-1 rounded-full', sel ? 'bg-white' : 'bg-blue')}
                  aria-label="today"
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="min-w-0 space-y-5">
          <Card className="flex flex-col items-center">
            <Ring
              size={240}
              label={`Planned ${Math.round(totals.kcal)} of ${targets.kcal} kcal; protein ${Math.round(totals.protein)} of ${m.protein} g, carbs ${Math.round(totals.carbs)} of ${m.carbs} g, fat ${Math.round(totals.fat)} of ${m.fat} g`}
              rings={[
                {
                  label: 'Calories',
                  value: totals.kcal,
                  max: targets.kcal,
                  color: 'var(--c-ring-kcal)',
                },
                {
                  label: 'Protein',
                  value: totals.protein,
                  max: m.protein,
                  color: 'var(--c-ring-protein)',
                },
                { label: 'Carbs', value: totals.carbs, max: m.carbs, color: 'var(--c-ring-carbs)' },
                { label: 'Fat', value: totals.fat, max: m.fat, color: 'var(--c-ring-fat)' },
              ]}
            >
              <span className="tabular text-[40px] font-bold leading-none tracking-tight">
                {Math.round(totals.kcal).toLocaleString()}
              </span>
              <span className="mt-1 text-[13px] text-text-2">
                of {targets.kcal.toLocaleString()} kcal
              </span>
            </Ring>
            <p className="mt-4 text-center text-[15px] text-text-2">
              {Math.abs(kcalLeft) < targets.kcal * 0.03
                ? 'Right on target.'
                : kcalLeft > 0
                  ? `${Math.round(kcalLeft)} kcal under target.`
                  : `${Math.round(-kcalLeft)} kcal over target.`}{' '}
              Outer ring is calories; inner rings are protein, carbs and fat.
            </p>
          </Card>

          <Card className="space-y-4">
            <SectionTitle className="mb-0">Macros</SectionTitle>
            <MacroBar
              label="Protein"
              value={totals.protein}
              target={m.protein}
              color="var(--c-ring-protein)"
            />
            <MacroBar
              label="Carbs"
              value={totals.carbs}
              target={m.carbs}
              color="var(--c-ring-carbs)"
            />
            <MacroBar label="Fat" value={totals.fat} target={m.fat} color="var(--c-ring-fat)" />
            <MacroBar label="Fiber" value={totals.fiber} target={m.fiber} color="#8E8E93" />
          </Card>
        </div>

        <div className="min-w-0 space-y-5">
          <Card>
            <SectionTitle>Calories by meal</SectionTitle>
            <div
              className="flex h-4 overflow-hidden rounded-full bg-fill"
              role="img"
              aria-label={stacked
                .map((x) => `${MEAL_LABEL[x]} ${Math.round(byMeal[x])} kcal`)
                .join(', ')}
            >
              {stacked.map((x) => (
                <div
                  key={x}
                  className="h-full border-r-2 border-card last:border-r-0"
                  style={{
                    width: `${(byMeal[x] / sumMeals) * 100}%`,
                    background: MEAL_META[x].color,
                  }}
                />
              ))}
            </div>
            <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {stacked.map((x) => (
                <li key={x} className="flex items-center gap-2 text-[13px]">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ background: MEAL_META[x].color }}
                    aria-hidden
                  />
                  <span className="text-text-2">{MEAL_LABEL[x]}</span>
                  <span className="tabular ml-auto font-semibold sm:ml-0">
                    {Math.round((byMeal[x] / sumMeals) * 100)}%
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <SectionTitle>Meals</SectionTitle>
            <ol className="relative space-y-3 before:absolute before:bottom-6 before:left-[19px] before:top-6 before:w-0.5 before:bg-separator">
              {slots.map(({ meal, slot, snackIndex }) => {
                const c = chosen(slot);
                const r = index.get(c.recipeId);
                if (!r) return null;
                const n = choiceNutrition(c, index);
                const { icon: Icon, time, color } = MEAL_META[meal];
                return (
                  <li key={`${meal}${snackIndex ?? ''}`} className="relative flex gap-3">
                    <span
                      className="z-10 mt-2 flex size-10 shrink-0 items-center justify-center rounded-full text-white"
                      style={{ background: color }}
                      aria-hidden
                    >
                      <Icon size={18} />
                    </span>
                    <button
                      type="button"
                      onClick={() => setOpen({ day: dayIdx, meal, snackIndex })}
                      className="press flex min-w-0 flex-1 items-center gap-3 rounded-control bg-fill/60 p-3 text-left hover:bg-fill"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="text-[12px] font-medium text-text-2">
                          {MEAL_LABEL[meal]} · {time}
                        </span>
                        <span className="block truncate font-semibold">{r.name}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-text-2">
                          <CuisineBadge cuisine={r.cuisine} />
                          <span className="tabular">
                            {Math.round(n.kcal)} kcal · P {Math.round(n.protein)} · C{' '}
                            {Math.round(n.carbs)} · F {Math.round(n.fat)}
                          </span>
                          {c.servings !== 1 && <span>{c.servings} servings</span>}
                          {c.leftover && <span className="text-green-text">Leftovers</span>}
                        </span>
                      </span>
                      <ChevronRight size={18} className="shrink-0 text-text-2" aria-hidden />
                    </button>
                  </li>
                );
              })}
            </ol>
          </Card>
        </div>
      </div>

      <RecipeSheet cell={open} index={index} onClose={() => setOpen(null)} onCell={setOpen} />
    </>
  );
}
