import { useEffect, useState } from 'react';
import { useProjection, useTargets } from '../../app/derived';
import { useStore } from '../../app/store';
import { Banner } from '../../components/Banner';
import { Sparkline } from '../../components/Sparkline';
import { loadRecipes } from '../../data/loadRecipes';
import { BMI_LABEL, BMI_NOTE, bmiCategory } from '../../lib/calc/bmr';
import { formatWeight } from '../../lib/calc/units';
import { formatShortDate } from '../../lib/dates';
import { eligibleRecipes } from '../../lib/planner/filter';

function MacroTile({ label, grams, color }: { label: string; grams: number; color: string }) {
  return (
    <div className="rounded-control bg-fill p-3 text-center">
      <span
        className="mx-auto mb-1.5 block h-1 w-8 rounded-full"
        style={{ background: color }}
        aria-hidden
      />
      <p className="tabular text-[20px] font-bold">{grams} g</p>
      <p className="text-[13px] text-text-2">{label}</p>
    </div>
  );
}

export function SummaryStep() {
  const targets = useTargets();
  const projection = useProjection();
  const units = useStore((s) => s.units);
  const goal = useStore((s) => s.goal);
  const prefs = useStore((s) => s.prefs);
  const [matches, setMatches] = useState<number | null>(null);

  useEffect(() => {
    loadRecipes()
      .then((lib) => setMatches(eligibleRecipes(lib.recipes, prefs.diet, prefs.allergens).length))
      .catch(() => setMatches(null));
  }, [prefs.diet, prefs.allergens]);

  const pts = projection.points.map((p) => ({ x: p.week, y: p.weightKg }));
  const year = new Date().getFullYear();

  return (
    <div className="space-y-5">
      <div className="rounded-card bg-card p-6 text-center shadow-card">
        <p className="text-text-2">Eat about</p>
        <p className="tabular my-1 text-[56px] font-bold leading-none tracking-tight text-kcal">
          {targets.kcal.toLocaleString()}
        </p>
        <p className="text-text-2">kcal a day</p>
        <div className="mt-5 grid grid-cols-3 gap-2">
          <MacroTile label="Protein" grams={targets.macros.protein} color="var(--c-ring-protein)" />
          <MacroTile label="Carbs" grams={targets.macros.carbs} color="var(--c-ring-carbs)" />
          <MacroTile label="Fat" grams={targets.macros.fat} color="var(--c-ring-fat)" />
        </div>
        <p className="mt-3 text-[13px] text-text-2">Fiber target: {targets.macros.fiber} g a day</p>
      </div>

      <div className="rounded-card bg-card p-5 shadow-card">
        <div className="flex items-baseline justify-between">
          <h2 className="title-3">Your timeline</h2>
          {projection.goalDate && goal.type !== 'maintain' && (
            <span className="text-[15px] font-semibold text-green-text">
              {formatShortDate(projection.goalDate, year)}
            </span>
          )}
        </div>
        <p className="mb-3 mt-1 text-[15px] text-text-2">
          {formatWeight(projection.startKg, units)} → {formatWeight(projection.targetKg, units)}
          {projection.goalWeek ? ` in about ${Math.ceil(projection.goalWeek)} weeks` : ''}
        </p>
        <Sparkline
          points={pts}
          goal={projection.targetKg}
          label={`Projected weight from ${formatWeight(projection.startKg, units)} to ${formatWeight(projection.targetKg, units)}`}
        />
        <p className="mt-3 text-[13px] text-text-2">
          BMI {targets.bmi.toFixed(1)} ({BMI_LABEL[bmiCategory(targets.bmi)]}). {BMI_NOTE}
        </p>
      </div>

      {targets.rails
        .filter((r) => r.severity !== 'block')
        .map((r) => (
          <Banner key={r.id} tone={r.severity === 'adjust' ? 'warning' : 'info'}>
            {r.message}
          </Banner>
        ))}
      {projection.message && <Banner tone="warning">{projection.message}</Banner>}

      {matches !== null && (
        <p className="text-center text-[15px] text-text-2">
          {matches} recipes match your diet and allergies. Your week of meals is built from these.
        </p>
      )}
    </div>
  );
}
