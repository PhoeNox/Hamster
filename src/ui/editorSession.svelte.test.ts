import { describe, expect, it, vi } from 'vitest';
import type { Recipe } from '../domain/recipes';
import { refused, stored, type Cycle, type UsedBy } from '../storage/written';
import { editorSession, type EditorSessionOptions } from './editorSession.svelte';

type Item = { name: string };
type SavedItem = Item & { id: string };

const usingRecipe: Recipe = { id: 'r1', name: 'Porridge', servings: 1, ingredients: [] };
const cycle: Cycle = { reason: 'cycle' };
const usedBy: UsedBy = { reason: 'usedBy', recipes: [usingRecipe] };

function submitEvent() {
  return { preventDefault: vi.fn() } as unknown as SubmitEvent & { preventDefault: ReturnType<typeof vi.fn> };
}

function open(initial: Item | SavedItem, overrides: Partial<EditorSessionOptions<Item | SavedItem, SavedItem>> = {}) {
  let name = $state(initial.name);
  const onDone = vi.fn();
  const onDeleted = vi.fn();
  const save = vi.fn(async (draft: Item | SavedItem) => stored({ ...draft, id: 'new' }));
  const remove = vi.fn(async () => stored());
  const session = editorSession<Item | SavedItem, SavedItem>(() => initial, {
    draft: () => (name ? { ...initial, name } : undefined),
    save,
    delete: remove,
    onDone,
    onDeleted,
    ...overrides,
  });
  return {
    session,
    onDone,
    onDeleted,
    save,
    remove,
    rename: (next: string) => (name = next),
  };
}

describe('editorSession', () => {
  it('tells a saved item from a Draft', () => {
    expect(open({ id: 'a', name: 'Oats' }).session.saved).toBe(true);
    expect(open({ name: 'Oats' }).session.saved).toBe(false);
  });

  it('keeps the item it opened with, unchanged by later edits of the source', () => {
    const item = $state({ id: 'a', name: 'Oats' });
    const session = editorSession(() => item, {
      draft: () => item,
      save: async () => stored(),
      delete: async () => stored(),
      onDone: () => {},
      onDeleted: () => {},
    });

    item.name = 'Rolled oats';

    expect(session.initial).toEqual({ id: 'a', name: 'Oats' });
  });

  it('is clean until the Draft differs from the item it opened with', () => {
    const { session, rename } = open({ id: 'a', name: 'Oats' });
    expect(session.dirty).toBe(false);

    rename('Rolled oats');
    expect(session.dirty).toBe(true);

    rename('Oats');
    expect(session.dirty).toBe(false);
  });

  it('counts input the Draft leaves out as a change', () => {
    let hidden = $state('');
    const { session } = open({ id: 'a', name: 'Oats' }, { hiddenInput: () => hidden });
    expect(session.dirty).toBe(false);

    hidden = 'typed';
    expect(session.dirty).toBe(true);
  });

  it('saves the Draft and is done with what the store saved', async () => {
    const { session, save, onDone, rename } = open({ name: 'Oats' });
    rename('Rolled oats');
    const event = submitEvent();

    await session.save(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(save).toHaveBeenCalledWith({ name: 'Rolled oats' });
    expect(onDone).toHaveBeenCalledWith({ name: 'Rolled oats', id: 'new' });
  });

  it('stays open when the store refuses the Draft', async () => {
    const { session, onDone } = open({ name: 'Oats' }, { save: async () => refused(cycle) });

    await session.save(submitEvent());

    expect(onDone).not.toHaveBeenCalled();
  });

  it('hands the refusal to the editor until a later save is stored', async () => {
    const save = vi.fn().mockResolvedValueOnce(refused(cycle)).mockResolvedValueOnce(stored({ name: 'Oats', id: 'new' }));
    const { session } = open({ name: 'Oats' }, { save });
    expect(session.refusal).toBeUndefined();

    await session.save(submitEvent());
    expect(session.refusal).toEqual(cycle);

    await session.save(submitEvent());
    expect(session.refusal).toBeUndefined();
  });

  it('stores the Draft some other way and stays open', async () => {
    const { session, onDone, rename } = open({ name: 'Oats' });
    rename('Rolled oats');
    const store = vi.fn(async () => stored());

    const written = await session.saveWith(store);

    expect(store).toHaveBeenCalledWith({ name: 'Rolled oats' });
    expect(written.ok).toBe(true);
    expect(onDone).not.toHaveBeenCalled();
  });

  it('refuses to save without a valid Draft', async () => {
    const { session, save, rename } = open({ name: 'Oats' });
    rename('');

    await expect(session.save(submitEvent())).rejects.toThrow();
    expect(save).not.toHaveBeenCalled();
  });

  it('deletes the saved item and tells the editor it is deleted, not saved', async () => {
    const { session, remove, onDone, onDeleted } = open({ id: 'a', name: 'Oats' });

    const blockedBy = await session.remove();

    expect(remove).toHaveBeenCalledWith('a');
    expect(onDeleted).toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
    expect(blockedBy).toEqual([]);
  });

  it('keeps an item that Recipes still use and names them', async () => {
    const { session, onDeleted } = open({ id: 'a', name: 'Oats' }, { delete: async () => refused(usedBy) });

    const blockedBy = await session.remove();

    expect(onDeleted).not.toHaveBeenCalled();
    expect(blockedBy).toEqual([usingRecipe]);
  });

  it('refuses to delete a Draft', async () => {
    const { session, remove } = open({ name: 'Oats' });

    await expect(session.remove()).rejects.toThrow();
    expect(remove).not.toHaveBeenCalled();
  });
});
