import { createSubscriber } from 'svelte/reactivity';
import type { Catalog } from '../domain/amountList';
import type { Serving } from '../domain/foods';
import { watchCatalog } from '../storage/readModels';

/** The stored Foods and Recipes, kept current while a component reads them. */
export type LiveCatalog = {
  /** `undefined` until both Foods and Recipes are loaded. */
  readonly current: Catalog | undefined;
  /** A Food's Servings; none while loading or for a deleted Food. */
  servingsOf(foodId: string): Serving[];
};

/** The one lookup of Foods and Recipes for editors: subscribes while read in an effect or the markup, unsubscribes after. */
export function liveCatalog(): LiveCatalog {
  let current = $state.raw<Catalog>();

  const subscribe = createSubscriber(() => {
    const subscription = watchCatalog().subscribe((loaded) => (current = loaded));
    return () => subscription.unsubscribe();
  });

  return {
    get current() {
      subscribe();
      return current;
    },
    servingsOf(foodId) {
      subscribe();
      return current?.foods.get(foodId)?.servings ?? [];
    },
  };
}
