import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Entry } from '../domain/diary';
import type { Food } from '../domain/foods';
import { readEntriesOfDay, saveEntry, saveFood, searchFoods } from '../storage/db';
import milk from './fixtures/milk-de-liquid-calcium.json';
import { reloadTrackedNutrients } from './reload';

const importedMilk: Food = {
  id: 'milk',
  name: 'Milk',
  baseUnit: 'ml',
  per100: { energy: 70 },
  servings: [],
  barcode: '4008452027602',
  source: 'openFoodFacts',
};
const unknownProduct: Food = { ...importedMilk, id: 'absent', barcode: '00000000' };
const coffee: Entry = {
  id: 'coffee',
  kind: 'food',
  time: '2026-11-20T08:00',
  occasion: 'breakfast',
  portion: { foodId: 'milk', name: 'Milk', baseUnit: 'ml', amount: 50, per100: { energy: 70 } },
};

function answer(url: URL): Response {
  const found = url.pathname.endsWith(`/${milk.product.code}`);
  const body = found ? JSON.stringify(milk) : '{"status":"failure"}';
  const headers = { 'content-type': 'application/json' };
  return new Response(body, { status: found ? 200 : 404, headers });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('reloadTrackedNutrients', () => {
  it('fills gaps of Imported Foods as edited meanwhile and of their past Entries, one product read every 4 seconds', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] });
    const fetchProduct = vi.fn(answer);
    vi.stubGlobal('fetch', fetchProduct);
    await saveFood(unknownProduct);
    await saveFood(importedMilk);
    await saveEntry(coffee);

    const reload = reloadTrackedNutrients(['energy', 'calcium']);
    await vi.waitFor(() => expect(vi.getTimerCount()).toBe(1));
    const editedMilk: Food = { ...importedMilk, name: 'Whole Milk', per100: { energy: 64 } };
    await saveFood(editedMilk);
    vi.advanceTimersByTime(3_999);
    expect(fetchProduct).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    await reload;

    expect(fetchProduct).toHaveBeenCalledTimes(2);
    const milkFoods = await searchFoods('whole milk');
    expect(milkFoods).toEqual([{ ...editedMilk, per100: { energy: 64, calcium: 120 } }]);
    const day = await readEntriesOfDay('2026-11-20');
    expect(day).toMatchObject([{ portion: { per100: { energy: 70, calcium: 120 } } }]);
  });
});
