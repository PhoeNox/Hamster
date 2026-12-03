import { describe, expect, it } from 'vitest';
import type { Food } from '../domain/foods';
import { readSettings, saveFood, saveSettings, searchFoods } from './db';

describe('settings', () => {
  it('default to the browser language until a choice is saved', async () => {
    const initial = await readSettings(['de-DE']);
    expect(initial.language).toBe('de');

    const chosen = { ...initial, language: 'en' as const };
    await saveSettings(chosen);

    const reloaded = await readSettings(['de-DE']);
    expect(reloaded).toEqual(chosen);
  });
});

describe('foods', () => {
  it('are found by name once saved, and saving again edits them', async () => {
    const yoghurt: Food = {
      id: 'yoghurt',
      name: 'Greek Yoghurt',
      baseUnit: 'g',
      per100: { energy: 97, protein: 9 },
      servings: [{ name: '1 cup', amount: 150 }],
      barcode: '4001234567890',
      source: 'custom',
    };
    const milk: Food = { id: 'milk', name: 'Milk', baseUnit: 'ml', per100: {}, servings: [], source: 'custom' };
    await saveFood(yoghurt);
    await saveFood(milk);

    const renamed = { ...yoghurt, name: 'Greek Yoghurt 10%' };
    await saveFood(renamed);

    const found = await searchFoods('yoghurt');
    expect(found).toEqual([renamed]);
  });
});
