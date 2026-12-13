import { liveQuery } from 'dexie';
import { createSubscriber } from 'svelte/reactivity';
import type { Catalog } from '../domain/amountList';
import type { Serving } from '../domain/foods';
import { foodsById, recipesById } from '../storage/db';

/** The stored Foods and Recipes, kept current while a component reads them. */
export type LiveCatalog = {
  /** `undefined` until both Foods and Recipes are loaded. */
  readonly current: Catalog | undefined;
  /** A Food's Servings; none while loading or for a deleted Food. */
  servingsOf(foodId: string): Serving[];
};

/** The one lookup of Foods and Recipes for editors: subscribes while read in an effect or the markup, unsubscribes after. */
export function liveCatalog(): LiveCatalog {
  let foods = $state.raw<Catalog['foods']>();
  let recipes = $state.raw<Catalog['recipes']>();

  const subscribe = createSubscriber(() => {
    const foodsSubscription = liveQuery(foodsById).subscribe((loaded) => (foods = loaded));
    const recipesSubscription = liveQuery(recipesById).subscribe((loaded) => (recipes = loaded));
    return () => {
      foodsSubscription.unsubscribe();
      recipesSubscription.unsubscribe();
    };
  });

  const current = $derived(foods && recipes ? { foods, recipes } : undefined);

  return {
    get current() {
      subscribe();
      return current;
    },
    servingsOf(foodId) {
      subscribe();
      return foods?.get(foodId)?.servings ?? [];
    },
  };
}
