import { useCallback, useEffect, useRef, useState } from 'react';
import {
  closestCenter,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { ListPlus, Shuffle, X } from 'lucide-react';
import { useTargets } from '../../app/derived';
import { useStore } from '../../app/store';
import { Button } from '../../components/Button';
import { LoadState } from '../../components/LoadState';
import { PageHeader } from '../../components/PageHeader';
import { Sheet } from '../../components/Sheet';
import { cx } from '../../components/cx';
import { MEAL_LABEL } from '../../data/labels';
import type { Meal, Recipe } from '../../data/types';
import { useRecipes } from '../../data/useRecipes';
import { addDays, formatShortDate, weekdayShort } from '../../lib/dates';
import { generatePlan } from '../../lib/planner/generate';
import { chosen, placeRecipe, swapCells } from '../../lib/planner/plan';
import { newSeed } from '../../lib/planner/rng';
import { bestServings, slotKcal } from '../../lib/planner/score';
import { AddRecipeSheet } from './AddRecipeSheet';
import { MealCard } from './MealCard';
import { cellId, PlanGrid } from './PlanGrid';
import { RecipeSheet, type CellRef } from './RecipeSheet';
import { SuggestionsTray } from './SuggestionsTray';

type DragData =
  { type: 'cell'; day: number; meal: Meal } | { type: 'suggestion'; recipeId: string };

const collisions: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length ? hits : closestCenter(args);
};

function useIsDesktop() {
  const [desktop, setDesktop] = useState(() => window.matchMedia('(min-width: 768px)').matches);
  useEffect(() => {
    const m = window.matchMedia('(min-width: 768px)');
    const on = () => setDesktop(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return desktop;
}

export function PlanPage() {
  const recipes = useRecipes();
  const plan = useStore((s) => s.plan);
  const prefs = useStore((s) => s.prefs);
  const planEdited = useStore((s) => s.planEdited);
  const setPlan = useStore((s) => s.setPlan);
  const targets = useTargets();
  const desktop = useIsDesktop();

  const [open, setOpen] = useState<CellRef | null>(null);
  const [adding, setAdding] = useState<Recipe | null>(null);
  const [trayOpen, setTrayOpen] = useState(false);
  const [confirmShuffle, setConfirmShuffle] = useState(false);
  const [active, setActive] = useState<DragData | null>(null);
  const [shake, setShake] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<number | undefined>(undefined);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space'] },
    }),
  );

  const say = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  }, []);

  if (recipes.status !== 'ready' || !plan) {
    return (
      <>
        <PageHeader title="Plan" subtitle="Building your week…" />
        <LoadState state={recipes} rows={4} />
      </>
    );
  }

  const { index, lib } = recipes;
  const meals: Meal[] = [
    'breakfast',
    'lunch',
    'dinner',
    ...(prefs.snacks ? ['snack' as const] : []),
  ];
  const dayName = (d: number) => {
    const date = addDays(plan.startDate, d);
    return `${weekdayShort(date)} ${formatShortDate(date)}`;
  };

  const reject = (id: string, msg: string) => {
    setShake(id);
    window.setTimeout(() => setShake(null), 420);
    say(msg);
  };

  const onDragStart = (e: DragStartEvent) => setActive((e.active.data.current as DragData) ?? null);
  const onDragEnd = ({ active: a, over }: DragEndEvent) => {
    setActive(null);
    const src = a.data.current as DragData | undefined;
    const dst = over?.data.current as { day: number; meal: Meal } | undefined;
    if (!src || !dst) return;
    const target = cellId(dst.day, dst.meal);
    if (src.type === 'cell') {
      if (src.meal !== dst.meal) {
        reject(
          target,
          `${MEAL_LABEL[src.meal]} cards stay in the ${MEAL_LABEL[src.meal].toLowerCase()} row.`,
        );
        return;
      }
      if (src.day === dst.day) return;
      setPlan(swapCells(plan, dst.meal, src.day, dst.day), true);
      say(
        `Swapped ${MEAL_LABEL[dst.meal].toLowerCase()} for ${dayName(src.day)} and ${dayName(dst.day)}.`,
      );
    } else {
      const r = index.get(src.recipeId);
      if (!r) return;
      if (!r.meals.includes(dst.meal)) {
        reject(target, `${r.name} isn’t a ${MEAL_LABEL[dst.meal].toLowerCase()} recipe.`);
        return;
      }
      const servings = bestServings(r, slotKcal(targets.kcal, dst.meal, prefs.snacks));
      setPlan(placeRecipe(plan, dst.day, dst.meal, { recipeId: r.id, servings }), true);
      say(`Added ${r.name} to ${dayName(dst.day)}.`);
    }
  };

  const announcements: Announcements = {
    onDragStart: ({ active: a }) => {
      const d = a.data.current as DragData;
      return d.type === 'cell'
        ? `Picked up ${dayName(d.day)} ${MEAL_LABEL[d.meal]}. Move to another day in the same row.`
        : `Picked up ${index.get(d.recipeId)?.name}.`;
    },
    onDragOver: ({ over }) => {
      const o = over?.data.current as { day: number; meal: Meal } | undefined;
      return o ? `Over ${dayName(o.day)} ${MEAL_LABEL[o.meal]}.` : 'Not over a meal.';
    },
    onDragEnd: ({ over }) => {
      const o = over?.data.current as { day: number; meal: Meal } | undefined;
      return o
        ? `Dropped on ${dayName(o.day)} ${MEAL_LABEL[o.meal]}.`
        : 'Dropped. Nothing changed.';
    },
    onDragCancel: () => 'Move cancelled.',
  };

  const shuffle = () => {
    setPlan(
      generatePlan({
        recipes: lib.recipes,
        prefs,
        targetKcal: targets.kcal,
        seed: newSeed(),
        startDate: plan.startDate,
      }),
    );
    setConfirmShuffle(false);
    say('New week generated.');
  };

  const overlay = (() => {
    if (!active) return null;
    if (active.type === 'suggestion') {
      const r = index.get(active.recipeId);
      return r ? <MealCard recipe={r} servings={1} lifted /> : null;
    }
    const day = plan.days[active.day];
    const slot = active.meal === 'snack' ? day.snacks[0] : day[active.meal];
    const c = slot && chosen(slot);
    const r = c && index.get(c.recipeId);
    return r ? (
      <div className="h-[116px]">
        <MealCard recipe={r} servings={c.servings} leftover={c.leftover} lifted />
      </div>
    ) : null;
  })();

  const tray = (
    <SuggestionsTray
      recipes={lib.recipes}
      prefs={prefs}
      target={targets.kcal}
      draggable={desktop}
      onAdd={(r) => {
        if (!desktop) setTrayOpen(false);
        setAdding(r);
      }}
    />
  );

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisions}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onDragCancel={() => setActive(null)}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'Press Space to pick up a meal, arrow keys to move it to another day in the same row, Space to drop, Escape to cancel. Enter opens the recipe.',
        },
      }}
    >
      <PageHeader
        title="Plan"
        subtitle={`${formatShortDate(plan.startDate)} – ${formatShortDate(addDays(plan.startDate, 6))} · drag a card to another day to swap`}
        actions={
          <>
            <Button
              variant={trayOpen ? 'primary' : 'secondary'}
              icon={<ListPlus size={18} />}
              onClick={() => setTrayOpen((o) => !o)}
              aria-expanded={trayOpen}
            >
              Suggestions
            </Button>
            <Button
              variant="secondary"
              icon={<Shuffle size={18} />}
              onClick={() => (planEdited ? setConfirmShuffle(true) : shuffle())}
            >
              Shuffle week
            </Button>
          </>
        }
      />

      <div className="flex gap-5">
        <div className="min-w-0 flex-1">
          <PlanGrid
            plan={plan}
            index={index}
            targetKcal={targets.kcal}
            meals={meals}
            shake={shake}
            onOpen={setOpen}
          />
          <p className="mt-3 text-[13px] text-text-2">
            Day totals: <span className="text-green-text">green</span> within 10% of your{' '}
            {targets.kcal.toLocaleString()} kcal target,{' '}
            <span className="text-orange-text">amber</span> within 20%,{' '}
            <span className="text-red-text">red</span> beyond. Tap a card for its recipe and the
            other options.
          </p>
        </div>

        {desktop && trayOpen && (
          <aside
            aria-label="Suggestions"
            className="animate-rise sticky top-24 flex h-[calc(100dvh-8rem)] w-72 shrink-0 flex-col rounded-card bg-bg"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="title-3">Suggestions</h2>
              <button
                type="button"
                onClick={() => setTrayOpen(false)}
                aria-label="Close suggestions"
                className="press flex size-11 items-center justify-center rounded-full text-text-2 hover:bg-fill"
              >
                <X size={18} />
              </button>
            </div>
            {tray}
          </aside>
        )}
      </div>

      {!desktop && (
        <Sheet open={trayOpen} onClose={() => setTrayOpen(false)} title="Suggestions">
          {tray}
        </Sheet>
      )}

      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }}>
        {overlay && <div className="w-[min(74vw,180px)] cursor-grabbing">{overlay}</div>}
      </DragOverlay>

      <RecipeSheet cell={open} index={index} onClose={() => setOpen(null)} onCell={setOpen} />
      <AddRecipeSheet
        key={adding?.id ?? 'none'}
        recipe={adding}
        target={targets.kcal}
        onClose={() => setAdding(null)}
      />

      <Sheet
        open={confirmShuffle}
        onClose={() => setConfirmShuffle(false)}
        title="Shuffle the whole week?"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setConfirmShuffle(false)}>
              Keep my changes
            </Button>
            <Button onClick={shuffle}>Shuffle</Button>
          </div>
        }
      >
        <p>
          You have rearranged this week by hand. Shuffling replaces every meal with a fresh plan.
        </p>
      </Sheet>

      <div
        role="status"
        aria-live="polite"
        className={cx(
          'pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-4 transition-opacity duration-200 md:bottom-8',
          toast ? 'opacity-100' : 'opacity-0',
        )}
      >
        {toast && (
          <span className="rounded-full bg-text px-4 py-2 text-[15px] text-bg shadow-lift">
            {toast}
          </span>
        )}
      </div>
    </DndContext>
  );
}
