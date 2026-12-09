import { Repeat } from 'lucide-react';
import { CUISINE_COLOR } from '../../data/labels';
import type { Recipe } from '../../data/types';
import { cx } from '../../components/cx';

interface Props {
  recipe: Recipe;
  servings: number;
  leftover?: boolean;
  compact?: boolean;
  lifted?: boolean;
}

/** Photo-free meal card: cuisine color strip, name, portion and calories. */
export function MealCard({ recipe, servings, leftover, compact, lifted }: Props) {
  const color = CUISINE_COLOR[recipe.cuisine];
  const kcal = Math.round(recipe.perServing.kcal * servings);
  return (
    <div
      className={cx(
        'relative h-full overflow-hidden rounded-[14px] bg-card text-left',
        lifted ? 'scale-[1.04] shadow-lift' : 'shadow-card',
        compact ? 'p-2 pl-3' : 'p-2.5 pl-3.5',
      )}
    >
      <span className="absolute inset-y-0 left-0 w-1" style={{ background: color }} aria-hidden />
      <p
        className={cx(
          'line-clamp-2 font-semibold leading-tight',
          compact ? 'text-[13px]' : 'text-[14px]',
        )}
      >
        {recipe.name}
      </p>
      <p className="tabular mt-1 text-[12px] text-text-2">
        {kcal} kcal{servings !== 1 && ` · ${servings}×`}
      </p>
      {leftover && (
        <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-green-text">
          <Repeat size={11} aria-hidden /> Leftovers
        </p>
      )}
    </div>
  );
}
