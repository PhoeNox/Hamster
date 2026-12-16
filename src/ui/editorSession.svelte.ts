import { untrack } from 'svelte';
import type { Recipe } from '../domain/recipes';
import type { Refusal, UsedBy, Written } from '../storage/written';
import { trackDirty } from './dirty.svelte';

export type EditorSessionOptions<T, Saved> = {
  /** The editor's Draft rule: the edited item, or `undefined` while a field is invalid. */
  draft: () => T | undefined;
  /** Input the Draft leaves out that still counts as a change, such as the content a Meal editor hides. */
  hiddenInput?: () => unknown;
  /** Stores the edited item; what it stored goes to `onDone`, a refusal keeps the editor open. */
  save: (draft: T) => Promise<Written<Saved, Refusal>>;
  /** Deletes the saved item, unless Recipes still use it. */
  delete: (id: string) => Promise<Written<void, UsedBy>>;
  /** Closes the editor after a save with what was saved. */
  onDone: (saved: Saved) => void;
  /** Closes the editor after a delete. */
  onDeleted: () => void;
};

export type EditorSession<T = unknown> = {
  /** The item the editor opened with, taken before any field changed; the editor builds its fields from it. */
  readonly initial: T;
  /** Whether the editor opened a saved item rather than a Draft; only a saved item can be deleted. */
  readonly saved: boolean;
  /** Whether the Draft or the hidden input differs from what the editor opened with. */
  readonly dirty: boolean;
  /** Why the store kept the last save out, until a later one is stored. */
  readonly refusal: Refusal | undefined;
  save(event: SubmitEvent): Promise<void>;
  /** Stores the Draft some other way, such as a Meal as a Recipe, and leaves the editor open. */
  saveWith<V, R extends Refusal>(store: (draft: T) => Promise<Written<V, R>>): Promise<Written<V, R>>;
  /** Deletes the saved item; resolves to the Recipes that still use it and kept it, otherwise the editor is done. */
  remove(): Promise<Recipe[]>;
};

/**
 * An editor over a saved item or a Draft, opened with `item`.
 * The editor keeps its fields and supplies the Draft rule over them; the session saves, deletes and tracks changes.
 */
export function editorSession<T extends object, Saved = void>(
  item: () => T,
  options: EditorSessionOptions<T, Saved>,
): EditorSession<T> {
  const initial = untrack(() => $state.snapshot(item())) as T;
  const id = 'id' in initial && typeof initial.id === 'string' ? initial.id : undefined;
  // The editor declares its fields after the session, from `initial`, so the Draft rule cannot run yet;
  // FullScreenPage reads `dirty` on mount, before any field changed.
  const changes = trackDirty(() => [options.draft(), options.hiddenInput?.()]);
  let refusal = $state.raw<Refusal>();

  async function saveWith<V, R extends Refusal>(store: (draft: T) => Promise<Written<V, R>>): Promise<Written<V, R>> {
    const draft = options.draft();
    if (!draft) throw new Error('Saved an item with an invalid field');
    const written = await store(draft);
    refusal = written.ok ? undefined : written.refusal;
    return written;
  }

  return {
    initial,
    saved: id !== undefined,
    get dirty() {
      return changes.dirty;
    },
    get refusal() {
      return refusal;
    },
    async save(event) {
      event.preventDefault();
      const written = await saveWith(options.save);
      if (written.ok) options.onDone(written.value);
    },
    saveWith,
    async remove() {
      if (id === undefined) throw new Error('Deleted an item that was never saved');
      const written = await options.delete(id);
      if (!written.ok) return written.refusal.recipes;
      options.onDeleted();
      return [];
    },
  };
}
