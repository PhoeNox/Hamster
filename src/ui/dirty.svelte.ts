import { untrack } from 'svelte';

/** Tracks whether a form's values differ from the ones it started with. */
export function trackDirty(read: () => unknown): { readonly dirty: boolean } {
  const serialize = () => JSON.stringify(read());
  const pristine = untrack(serialize);
  const current = $derived(serialize());
  return {
    get dirty() {
      return current !== pristine;
    },
  };
}
