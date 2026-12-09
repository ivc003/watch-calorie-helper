import { Clock, ExternalLink, Flame, Gauge, Wallet } from 'lucide-react';
import { CuisineBadge } from '../../components/CuisineBadge';
import { ALLERGEN_LABEL } from '../../data/labels';
import { fdcUrl, type Nutrition, type Recipe } from '../../data/types';
import { scaled } from '../../lib/planner/plan';

const ROWS: { key: keyof Nutrition; label: string; unit: string }[] = [
  { key: 'kcal', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Carbs', unit: 'g' },
  { key: 'fat', label: 'Fat', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'sugar', label: 'Sugar', unit: 'g' },
  { key: 'sodium', label: 'Sodium', unit: 'mg' },
];

const fmt = (n: number, unit: string) =>
  unit === 'g' ? n.toFixed(n < 10 ? 1 : 0) : Math.round(n).toLocaleString();

export const servingsLabel = (s: number) => `${s} serving${s === 1 ? '' : 's'}`;

/** Everything about one recipe: facts, nutrition (per serving and your portion), ingredients, steps. */
export function RecipeDetails({ recipe, servings }: { recipe: Recipe; servings: number }) {
  const portion = scaled(recipe.perServing, servings);
  const diet = recipe.diet.vegan
    ? 'Vegan'
    : recipe.diet.vegetarian
      ? 'Vegetarian'
      : recipe.diet.pescatarian
        ? 'Pescatarian'
        : null;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-text-2">
        <CuisineBadge cuisine={recipe.cuisine} />
        <span className="inline-flex items-center gap-1">
          <Clock size={14} aria-hidden /> {recipe.timeMin} min
        </span>
        <span className="inline-flex items-center gap-1 capitalize">
          <Gauge size={14} aria-hidden /> {recipe.difficulty}
        </span>
        <span className="inline-flex items-center gap-1" aria-label={`Cost ${recipe.cost} of 3`}>
          <Wallet size={14} aria-hidden /> {'$'.repeat(recipe.cost)}
        </span>
        {recipe.spice > 0 && (
          <span
            className="inline-flex items-center gap-1"
            aria-label={`Spice ${recipe.spice} of 3`}
          >
            <Flame size={14} aria-hidden className="text-red-text" /> {'●'.repeat(recipe.spice)}
          </span>
        )}
        {diet && (
          <span className="rounded-full bg-green/15 px-2 py-0.5 text-green-text">{diet}</span>
        )}
      </div>

      <section aria-labelledby="nutri">
        <h3 id="nutri" className="mb-2 font-semibold">
          Nutrition
        </h3>
        <div className="overflow-hidden rounded-control border border-separator">
          <table className="tabular w-full text-[15px]">
            <thead className="bg-fill text-[13px] text-text-2">
              <tr>
                <th className="px-3 py-2 text-left font-medium">Per</th>
                <th className="px-3 py-2 text-right font-medium">1 serving</th>
                <th className="px-3 py-2 text-right font-medium">Your {servingsLabel(servings)}</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(({ key, label, unit }) => (
                <tr key={key} className="border-t border-separator">
                  <th scope="row" className="px-3 py-1.5 text-left font-normal">
                    {label}
                  </th>
                  <td className="px-3 py-1.5 text-right text-text-2">
                    {fmt(recipe.perServing[key], unit)} {unit}
                  </td>
                  <td className="px-3 py-1.5 text-right font-semibold">
                    {fmt(portion[key], unit)} {unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {recipe.allergens.length > 0 && (
          <p className="mt-2 text-[13px] text-text-2">
            Contains: {recipe.allergens.map((a) => ALLERGEN_LABEL[a]).join(', ')}
          </p>
        )}
      </section>

      <section aria-labelledby="ingr">
        <h3 id="ingr" className="mb-1 font-semibold">
          Ingredients
        </h3>
        <p className="mb-2 text-[13px] text-text-2">
          Makes {recipe.servings} servings. Your portion is {servingsLabel(servings)}.
        </p>
        <ul className="divide-y divide-separator">
          {recipe.ingredients.map((i) => (
            <li key={i.name + i.grams} className="flex items-baseline justify-between gap-3 py-2">
              <span>
                <span className="block">{i.display}</span>
                <a
                  href={fdcUrl(i.fdcId)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[13px] text-blue-text hover:underline"
                >
                  {i.name}
                  <ExternalLink size={12} aria-label="(USDA entry, opens in new tab)" />
                </a>
              </span>
              <span className="tabular shrink-0 text-[15px] text-text-2">{i.grams} g</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="steps">
        <h3 id="steps" className="mb-2 font-semibold">
          Steps
        </h3>
        <ol className="space-y-3">
          {recipe.steps.map((s, n) => (
            <li key={n} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-blue/10 text-[13px] font-semibold text-blue-text">
                {n + 1}
              </span>
              <span className="leading-snug">{s}</span>
            </li>
          ))}
        </ol>
      </section>

      <p className="border-t border-separator pt-3 text-[13px] text-text-2">
        Nutrition data:{' '}
        <a
          href="https://fdc.nal.usda.gov/"
          target="_blank"
          rel="noreferrer"
          className="text-blue-text underline underline-offset-2"
        >
          USDA FoodData Central
        </a>{' '}
        (public domain). Tap an ingredient to see its USDA entry.
      </p>
    </div>
  );
}
