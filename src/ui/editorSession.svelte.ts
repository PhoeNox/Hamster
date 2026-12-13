import type { Recipe } from '../domain/recipes';
import type { Refusal, UsedBy, Written } from '../storage/written';
import { trackDirty } from './dirty.svelte';

export type EditorSessionOptions<T, Saved> = {
  /** The editor's Draft rule: the edited item, or `undefined` while a field is invalid. */
  draft: () => T | undefined;
  /** Stores the edited item; what it stored goes to `onDone`, a refusal keeps the editor open. */
  save: (draft: T) => Promise<Written<Saved, Refusal>>;
  /** Deletes the saved item, unless Recipes still use it. */
  delete: (id: string) => Promise<Written<void, UsedBy>>;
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
      const written = await options.save(draft);
      if (written.ok) options.onDone(written.value);
    },
    async remove() {
      // Editors show the delete button only when `saved`.
      if (id === undefined) throw new Error('Deleted an item that was never saved');
      const written = await options.delete(id);
      if (!written.ok) return written.refusal.recipes;
      options.onDone();
      return [];
    },
  };
}
