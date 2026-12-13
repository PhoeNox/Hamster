import type { Recipe } from '../domain/recipes';
import { trackDirty } from './dirty.svelte';

/** What a store's `save` returns when it keeps the Draft out, such as a Recipe that would contain itself; the editor stays open. */
export const refused = Symbol('refused');

export type EditorSessionOptions<T, Saved> = {
  /** The editor's Draft rule: the edited item, or `undefined` while a field is invalid. */
  draft: () => T | undefined;
  /** Stores the edited item; its result goes to `onDone`. */
  save: (draft: T) => Promise<Saved | typeof refused>;
  /** Deletes the saved item; `blockedBy` lists the Recipes that still use it and keep it. */
  delete: (id: string) => Promise<{ blockedBy: Recipe[] } | void>;
  /** Closes the editor after a save or a delete; a delete passes nothing. */
  onDone: (saved?: Saved) => void;
};

export type EditorSession = {
  /** Whether the editor opened a saved item rather than a Draft; only a saved item can be deleted. */
  readonly saved: boolean;
  /** Whether the Draft differs from the item the editor opened with. */
  readonly dirty: boolean;
  /** The editor form's submit handler. */
  save(event: SubmitEvent): Promise<void>;
  /** Deletes the saved item; resolves to the Recipes that still use it and kept it, otherwise the editor is done. */
  remove(): Promise<Recipe[]>;
};

/**
 * An editor over a saved item or a Draft: `initial` is the item it opened with, taken before any field changed.
 * The editor keeps its fields and supplies the Draft rule over them; the session saves, deletes and tracks changes.
 */
export function editorSession<T extends object, Saved = void>(
  initial: T,
  options: EditorSessionOptions<T, Saved>,
): EditorSession {
  const id = 'id' in initial && typeof initial.id === 'string' ? initial.id : undefined;
  const changes = trackDirty(options.draft);

  return {
    saved: id !== undefined,
    get dirty() {
      return changes.dirty;
    },
    async save(event) {
      event.preventDefault();
      const draft = options.draft();
      if (!draft) throw new Error('Saved an item with an invalid field');
      const saved = await options.save(draft);
      if (saved !== refused) options.onDone(saved);
    },
    async remove() {
      // Editors show the delete button only when `saved`.
      if (id === undefined) throw new Error('Deleted an item that was never saved');
      const result = await options.delete(id);
      const blockedBy = result?.blockedBy ?? [];
      if (blockedBy.length === 0) options.onDone();
      return blockedBy;
    },
  };
}
