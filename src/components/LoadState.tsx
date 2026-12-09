import type { RecipesState } from '../data/useRecipes';
import { Banner } from './Banner';
import { Button } from './Button';

/** Skeleton while recipes load, friendly error with retry if they fail. Null when ready. */
export function LoadState({ state, rows = 3 }: { state: RecipesState; rows?: number }) {
  if (state.status === 'ready') return null;
  if (state.status === 'error')
    return (
      <Banner tone="block">
        <p className="font-semibold">We couldn’t load the recipe library.</p>
        <p className="mt-1">Check your connection and try again. ({state.error})</p>
        <Button size="sm" className="mt-3" onClick={state.retry}>
          Try again
        </Button>
      </Banner>
    );
  return (
    <div aria-busy="true" aria-label="Loading recipes" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-24 animate-pulse rounded-card bg-card shadow-card" />
      ))}
    </div>
  );
}
