import { useSyncExternalStore } from 'react';
import { indexRecipes, type RecipeIndex } from '../lib/planner/plan';
import { loadRecipes } from './loadRecipes';
import type { RecipeLibrary } from './types';

export type RecipesState =
  | { status: 'loading' }
  | { status: 'error'; error: string; retry: () => void }
  | { status: 'ready'; lib: RecipeLibrary; index: RecipeIndex };

let state: RecipesState = { status: 'loading' };
let started = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function start() {
  started = true;
  state = { status: 'loading' };
  emit();
  loadRecipes()
    .then((lib) => {
      state = { status: 'ready', lib, index: indexRecipes(lib.recipes) };
      emit();
    })
    .catch((e: unknown) => {
      state = { status: 'error', error: e instanceof Error ? e.message : String(e), retry: start };
      emit();
    });
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!started) start();
  return () => listeners.delete(cb);
}

/** The static recipe library, loaded once and shared by every screen. */
export const useRecipes = (): RecipesState => useSyncExternalStore(subscribe, () => state);
