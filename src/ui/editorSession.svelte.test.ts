import { describe, expect, it, vi } from 'vitest';
import type { Recipe } from '../domain/recipes';
import { editorSession, refused, type EditorSessionOptions } from './editorSession.svelte';

type Item = { name: string };
type SavedItem = Item & { id: string };

const usingRecipe: Recipe = { id: 'r1', name: 'Porridge', servings: 1, ingredients: [] };

function submitEvent() {
  return { preventDefault: vi.fn() } as unknown as SubmitEvent & { preventDefault: ReturnType<typeof vi.fn> };
}

function open(initial: Item | SavedItem, overrides: Partial<EditorSessionOptions<Item | SavedItem, SavedItem>> = {}) {
  let name = $state(initial.name);
  const onDone = vi.fn();
  const save = vi.fn(async (draft: Item | SavedItem) => ({ ...draft, id: 'new' }));
  const remove = vi.fn(async () => ({ blockedBy: [] }));
  const session = editorSession<Item | SavedItem, SavedItem>(initial, {
    draft: () => (name ? { ...initial, name } : undefined),
    save,
    delete: remove,
    onDone,
    ...overrides,
  });
  return {
    session,
    onDone,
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

  it('is clean until the Draft differs from the item it opened with', () => {
    const { session, rename } = open({ id: 'a', name: 'Oats' });
    expect(session.dirty).toBe(false);

    rename('Rolled oats');
    expect(session.dirty).toBe(true);

    rename('Oats');
    expect(session.dirty).toBe(false);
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
    const { session, onDone } = open({ name: 'Oats' }, { save: async () => refused });

    await session.save(submitEvent());

    expect(onDone).not.toHaveBeenCalled();
  });

  it('refuses to save without a valid Draft', async () => {
    const { session, save, rename } = open({ name: 'Oats' });
    rename('');

    await expect(session.save(submitEvent())).rejects.toThrow();
    expect(save).not.toHaveBeenCalled();
  });

  it('deletes the saved item and is done', async () => {
    const { session, remove, onDone } = open({ id: 'a', name: 'Oats' });

    const blockedBy = await session.remove();

    expect(remove).toHaveBeenCalledWith('a');
    expect(onDone).toHaveBeenCalledWith();
    expect(blockedBy).toEqual([]);
  });

  it('is done after a delete whose store reports nothing', async () => {
    const { session, onDone } = open({ id: 'a', name: 'Oats' }, { delete: async () => {} });

    await session.remove();

    expect(onDone).toHaveBeenCalled();
  });

  it('keeps an item that Recipes still use and names them', async () => {
    const { session, onDone } = open({ id: 'a', name: 'Oats' }, { delete: async () => ({ blockedBy: [usingRecipe] }) });

    const blockedBy = await session.remove();

    expect(onDone).not.toHaveBeenCalled();
    expect(blockedBy).toEqual([usingRecipe]);
  });

  it('refuses to delete a Draft', async () => {
    const { session, remove } = open({ name: 'Oats' });

    await expect(session.remove()).rejects.toThrow();
    expect(remove).not.toHaveBeenCalled();
  });
});
