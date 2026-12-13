import { describe, expect, it } from 'vitest';
import type { FoodEntry } from '../domain/diary';
import type { Food } from '../domain/foods';
import type { Recipe } from '../domain/recipes';
import { saveDailyTarget, saveEntry, saveFood, saveRecipe, saveSettings } from './db';
import { watchCatalog, watchDay, watchFoodSearch, watchRecipeSearch, watchSettings, watchTargetsOn, type Live } from './readModels';

/** Subscribes to a read model and resolves the first value that passes `until`. */
function valueOf<T>(live: Live<T>, until: (value: T) => boolean = () => true): Promise<T> {
  return new Promise((resolve) => {
    const subscription = live.subscribe((value) => {
      if (!until(value)) return;
      queueMicrotask(() => subscription.unsubscribe());
      resolve(value);
    });
  });
}

const rye: Food = { id: 'rye', name: 'Rye Bread', baseUnit: 'g', per100: { energy: 220 }, servings: [], source: 'custom' };
const toast: FoodEntry = {
  id: 'toast',
  kind: 'food',
  time: '2026-12-05T08:00',
  occasion: 'breakfast',
  portion: { foodId: 'rye', name: 'Rye Bread', baseUnit: 'g', amount: 50, per100: { energy: 220 } },
};

describe('the Day read model', () => {
  it('holds the Entries and daily targets of its day and follows later writes', async () => {
    await saveDailyTarget({ nutrient: 'energy', max: 2000, validFrom: '2026-12-01' });
    const day = watchDay('2026-12-05');

    const empty = await valueOf(day);
    expect(empty).toEqual({ entries: [], targets: { energy: { nutrient: 'energy', max: 2000, validFrom: '2026-12-01' } } });

    await saveEntry(toast);
    const logged = await valueOf(day, (value) => value.entries.length > 0);
    expect(logged.entries).toEqual([toast]);
  });
});

describe('the daily targets read model', () => {
  it('holds the targets that apply on its day', async () => {
    await saveDailyTarget({ nutrient: 'protein', min: 80, validFrom: '2026-12-10' });

    const before = await valueOf(watchTargetsOn('2026-12-09'));
    const after = await valueOf(watchTargetsOn('2026-12-10'));

    expect(before.protein).toBeUndefined();
    expect(after.protein).toEqual({ nutrient: 'protein', min: 80, validFrom: '2026-12-10' });
  });
});

describe('the search read models', () => {
  it('find Foods and Recipes by name and follow later writes', async () => {
    const search = watchFoodSearch('rye');
    await saveFood(rye);
    expect(await valueOf(search, (found) => found.length > 0)).toEqual([rye]);

    const sandwich: Recipe = { id: 'sandwich', name: 'Rye Sandwich', servings: 1, ingredients: [] };
    await saveRecipe(sandwich);
    expect(await valueOf(watchRecipeSearch('sandwich'))).toEqual([sandwich]);
  });
});

describe('the Catalog read model', () => {
  it('holds every Food and Recipe by id', async () => {
    const soup: Recipe = { id: 'soup', name: 'Soup', servings: 2, ingredients: [] };
    await saveFood(rye);
    await saveRecipe(soup);

    const catalog = await valueOf(watchCatalog());

    expect(catalog.foods.get('rye')).toEqual(rye);
    expect(catalog.recipes.get('soup')).toEqual(soup);
  });
});

describe('the Settings read model', () => {
  it('defaults to the browser language and follows saved Settings', async () => {
    const settings = watchSettings(['de-DE']);
    expect((await valueOf(settings)).language).toBe('de');

    await saveSettings({ trackedNutrients: ['fat'], language: 'en' });
    const saved = await valueOf(settings, (value) => value.language === 'en');
    expect(saved).toEqual({ trackedNutrients: ['fat'], language: 'en' });
  });
});
