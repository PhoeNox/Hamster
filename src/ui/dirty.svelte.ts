import { untrack } from 'svelte';

/**
 * Tracks whether a form's values differ from the ones it started with: the ones of the first `dirty` read.
 * So `read` may name fields declared after the tracker, as long as nothing changes them before that read.
 */
export function trackDirty(read: () => unknown): { readonly dirty: boolean } {
  const current = $derived(JSON.stringify(read()));
  let pristine: string | undefined;
  return {
    get dirty() {
      pristine ??= untrack(() => current);
      return current !== pristine;
    },
  };
}
