import type { RecipeLibrary } from './types';

let cache: Promise<RecipeLibrary> | undefined;

/** Fetches the static recipe library once (served from public/data). */
export function loadRecipes(): Promise<RecipeLibrary> {
  cache ??= fetch(`${import.meta.env.BASE_URL}data/recipes.json`).then((res) => {
    if (!res.ok) throw new Error(`Could not load recipes (HTTP ${res.status})`);
    return res.json() as Promise<RecipeLibrary>;
  });
  cache.catch(() => {
    cache = undefined; // allow a retry after a failed load
  });
  return cache;
}
