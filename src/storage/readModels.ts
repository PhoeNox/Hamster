import { liveQuery } from 'dexie';
import type { Catalog } from '../domain/amountList';
import type { Entry } from '../domain/diary';
import type { Food } from '../domain/foods';
import type { Recipe } from '../domain/recipes';
import type { Settings } from '../domain/settings';
import type { TargetsByNutrient } from '../domain/targets';
import { foodsById, readEntriesOfDay, readSettings, readTargetsOn, recipesById, searchFoods, searchRecipes } from './db';

/**
 * Stored data that tells its subscribers its current value and again after every write that changes it.
 * Svelte reads one as a store: `$day`.
 */
export type Live<T> = {
  subscribe(next: (value: T) => void): { unsubscribe(): void };
};

/** What the Day view shows of one calendar day. */
export type Day = { entries: Entry[]; targets: TargetsByNutrient };

export function watchDay(day: string): Live<Day> {
  return liveQuery(async () => {
    const entries = await readEntriesOfDay(day);
    const targets = await readTargetsOn(day);
    return { entries, targets };
  });
}

export function watchTargetsOn(day: string): Live<TargetsByNutrient> {
  return liveQuery(() => readTargetsOn(day));
}

export function watchFoodSearch(query: string): Live<Food[]> {
  return liveQuery(() => searchFoods(query));
}

export function watchRecipeSearch(query: string): Live<Recipe[]> {
  return liveQuery(() => searchRecipes(query));
}

export function watchCatalog(): Live<Catalog> {
  return liveQuery(async () => {
    const foods = await foodsById();
    const recipes = await recipesById();
    return { foods, recipes };
  });
}

/** The saved Settings, or the defaults for `browserLanguages` until some are saved. */
export function watchSettings(browserLanguages: readonly string[]): Live<Settings> {
  return liveQuery(() => readSettings(browserLanguages));
}
