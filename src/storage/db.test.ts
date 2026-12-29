import { describe, expect, it } from 'vitest';
import type { Entry, FoodEntryDraft, Meal, MealDraft, Portion } from '../domain/diary';
import type { Food, FoodDraft } from '../domain/foods';
import type { Recipe, RecipeDraft } from '../domain/recipes';
import type { DailyTarget } from '../domain/targets';
import {
  db,
  deleteEntry,
  deleteFood,
  deleteRecipe,
  logRecipeAsMeal,
  readEntriesOfDay,
  readSettings,
  saveDailyTarget,
  saveEntry,
  saveFood,
  saveMealAsRecipe,
  saveRecipe,
  saveSettings,
  searchFoods,
  searchRecipes,
  updateFood,
} from './db';

describe('settings', () => {
  it('default to the browser language until a choice is saved', async () => {
    const initial = await readSettings(['de-DE']);
    expect(initial.language).toBe('de');

    const chosen = { ...initial, language: 'en' as const };
    const written = await saveSettings(chosen);
    expect(written).toEqual({ ok: true, value: undefined });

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

  it('get an id when first saved as a draft', async () => {
    const draft: FoodDraft = { name: 'Rye Bread', baseUnit: 'g', per100: {}, servings: [], source: 'custom' };

    const written = await saveFood(draft);

    expect(written).toEqual({ ok: true, value: { ...draft, id: expect.any(String) } });
    const found = await searchFoods('rye');
    expect(found).toEqual([written.ok && written.value]);
  });

  it('are updated from their stored state, and the update is refused once the Food is gone', async () => {
    const quark: Food = { id: 'quark', name: 'Quark', baseUnit: 'g', per100: { energy: 67 }, servings: [], source: 'custom' };
    await saveFood(quark);
    await saveFood({ ...quark, name: 'Low-fat Quark' });

    const updated = await updateFood('quark', (food) => ({ ...food, per100: { ...food.per100, protein: 12 } }));

    const expected: Food = { ...quark, name: 'Low-fat Quark', per100: { energy: 67, protein: 12 } };
    expect(updated).toEqual({ ok: true, value: expected });
    expect(await searchFoods('quark')).toEqual([expected]);
    await deleteFood('quark');
    expect(await updateFood('quark', (food) => food)).toEqual({ ok: false, refusal: { reason: 'gone' } });
  });
});

describe('entries', () => {
  it('are read per calendar day sorted by time, and can be edited and deleted', async () => {
    const portion: Portion = { foodId: 'bread', name: 'Bread', baseUnit: 'g', amount: 80, per100: { energy: 250 } };
    const lateSnack: Entry = { id: 'late', kind: 'food', time: '2026-12-03T23:59', occasion: 'snacks', portion };
    const breakfast: Entry = { id: 'breakfast', kind: 'food', time: '2026-12-03T00:00', occasion: 'breakfast', portion };
    const lunch: Entry = { id: 'lunch', kind: 'food', time: '2026-12-03T12:30', occasion: 'lunch', portion };
    const nextMorning: Entry = { id: 'next', kind: 'food', time: '2026-12-04T00:00', occasion: 'breakfast', portion };
    const previousNight: Entry = { id: 'previous', kind: 'food', time: '2026-12-02T23:59', occasion: 'snacks', portion };
    for (const entry of [lateSnack, lunch, nextMorning, breakfast, previousNight]) await saveEntry(entry);

    const largerLunch = { ...lunch, portion: { ...portion, amount: 120 } };
    const savedLunch = await saveEntry(largerLunch);
    const deletedSnack = await deleteEntry('late');
    expect(savedLunch).toEqual({ ok: true, value: undefined });
    expect(deletedSnack).toEqual({ ok: true, value: undefined });

    const day = await readEntriesOfDay('2026-12-03');
    expect(day).toEqual([breakfast, largerLunch]);
  });

  it('get an id when a new Meal is first saved', async () => {
    const draft: MealDraft = { kind: 'meal', time: '2026-12-07T12:00', occasion: 'lunch', name: 'Salad', servings: 1, portions: [] };

    await saveEntry(draft);

    const day = await readEntriesOfDay('2026-12-07');
    expect(day).toEqual([{ ...draft, id: expect.any(String) }]);
  });
  it('get an id when a new Food Entry is first saved', async () => {
    const portion: Portion = { foodId: 'apple', name: 'Apple', baseUnit: 'g', amount: 150, per100: { energy: 52 } };
    const draft: FoodEntryDraft = { kind: 'food', time: '2026-12-05T10:00', occasion: 'snacks', portion };

    await saveEntry(draft);

    const day = await readEntriesOfDay('2026-12-05');
    expect(day).toEqual([{ ...draft, id: expect.any(String) }]);
  });
});

describe('logging', () => {
  it('stores a Recipe as a new Meal with the Portions of its nested Recipes', async () => {
    const flour: Food = { id: 'flour', name: 'Flour', baseUnit: 'g', per100: {}, servings: [], source: 'custom' };
    const cheese: Food = { id: 'cheese', name: 'Cheese', baseUnit: 'g', per100: {}, servings: [], source: 'custom' };
    const base: Recipe = { id: 'base', name: 'Base', servings: 1, ingredients: [{ kind: 'food', foodId: 'flour', amount: 200 }] };
    const ingredients: Recipe['ingredients'] = [
      { kind: 'recipe', recipeId: 'base', servings: 1 },
      { kind: 'food', foodId: 'cheese', amount: 100 },
    ];
    const cheesePizza: Recipe = { id: 'cheese-pizza', name: 'Cheese Pizza', servings: 2, ingredients };
    await saveFood(flour);
    await saveFood(cheese);
    await saveRecipe(base);
    await saveRecipe(cheesePizza);

    const logged = await logRecipeAsMeal('cheese-pizza', 1, '2026-12-06T19:00', 'dinner');
    expect(logged).toEqual({ ok: true, value: undefined });

    const day = await readEntriesOfDay('2026-12-06');
    expect(day).toMatchObject([
      {
        kind: 'meal',
        time: '2026-12-06T19:00',
        occasion: 'dinner',
        name: 'Cheese Pizza',
        servings: 1,
        recipeId: 'cheese-pizza',
        portions: [
          { foodId: 'flour', amount: 100 },
          { foodId: 'cheese', amount: 50 },
        ],
      },
    ]);
  });
});

describe('saving a Food', () => {
  it('backfills its missing values into past Entries without changing known ones', async () => {
    const bread: Food = {
      id: 'bread',
      name: 'Bread',
      baseUnit: 'g',
      per100: { energy: 250 },
      servings: [],
      source: 'custom',
    };
    const portion: Portion = { foodId: 'bread', name: 'Bread', baseUnit: 'g', amount: 100, per100: { energy: 250 } };
    const past: Entry = { id: 'past', kind: 'food', time: '2026-11-20T08:00', occasion: 'breakfast', portion };
    await saveFood(bread);
    await saveEntry(past);

    const corrected = { ...bread, per100: { energy: 220, protein: 8 } };
    await saveFood(corrected);

    const day = await readEntriesOfDay('2026-11-20');
    expect(day).toEqual([{ ...past, portion: { ...portion, per100: { energy: 250, protein: 8 } } }]);
  });
});

describe('recipes', () => {
  it('are found by name once saved, and saving one that would contain itself is rejected', async () => {
    const dough: Recipe = { id: 'dough', name: 'Pizza Dough', servings: 1, ingredients: [] };
    const pizza: Recipe = { id: 'pizza', name: 'Pizza', servings: 4, ingredients: [{ kind: 'recipe', recipeId: 'dough', servings: 1 }] };
    await saveRecipe(dough);
    await saveRecipe(pizza);

    const doughWithPizza: Recipe = { ...dough, ingredients: [{ kind: 'recipe', recipeId: 'pizza', servings: 1 }] };
    const result = await saveRecipe(doughWithPizza);

    expect(result).toEqual({ ok: false, refusal: { reason: 'cycle' } });
    const found = await searchRecipes('dough');
    expect(found).toEqual([dough]);
  });

  it('get an id when first saved as a draft', async () => {
    const draft: RecipeDraft = { name: 'Flatbread', servings: 2, ingredients: [] };

    await saveRecipe(draft);

    const found = await searchRecipes('flatbread');
    expect(found).toEqual([{ ...draft, id: expect.any(String) }]);
  });
});

describe('saving a Meal as a Recipe', () => {
  it('is refused while the Food of a Portion was deleted, naming those Foods', async () => {
    const oats: Food = { id: 'oats', name: 'Oats', baseUnit: 'g', per100: {}, servings: [], source: 'custom' };
    const oatPortion: Portion = { foodId: 'oats', name: 'Oats', baseUnit: 'g', amount: 60, per100: {} };
    const gonePortion: Portion = { foodId: 'gone', name: 'Old Honey', baseUnit: 'g', amount: 10, per100: {} };
    const porridge: Meal = { id: 'porridge', kind: 'meal', time: '2026-12-03T07:00', occasion: 'breakfast', name: 'Porridge', servings: 1, portions: [oatPortion, gonePortion] };
    await saveFood(oats);

    const refused = await saveMealAsRecipe(porridge);

    expect(refused).toEqual({ ok: false, refusal: { reason: 'deletedFoods', foods: ['Old Honey'] } });
    const nothingSaved = await searchRecipes('porridge');
    expect(nothingSaved).toEqual([]);

    const plain: Meal = { ...porridge, portions: [oatPortion] };
    const saved = await saveMealAsRecipe(plain);

    expect(saved).toEqual({ ok: true, value: undefined });
    const recipes = await searchRecipes('porridge');
    expect(recipes).toMatchObject([{ name: 'Porridge', ingredients: [{ foodId: 'oats', amount: 60 }] }]);
  });
});

describe('daily targets', () => {
  it('keep one target per Nutrient and day, so a second change on the same day replaces the first', async () => {
    const earlier: DailyTarget = { nutrient: 'protein', min: 80, validFrom: '2026-12-01' };
    const morning: DailyTarget = { nutrient: 'protein', min: 90, validFrom: '2026-12-03' };
    const evening: DailyTarget = { nutrient: 'protein', min: 100, max: 150, validFrom: '2026-12-03' };
    const energy: DailyTarget = { nutrient: 'energy', max: 2200, validFrom: '2026-12-03' };
    for (const target of [earlier, morning, evening, energy]) {
      const written = await saveDailyTarget(target);
      expect(written).toEqual({ ok: true, value: undefined });
    }

    const saved = await db.dailyTargets.toArray();
    expect(saved).toHaveLength(3);
    expect(saved).toEqual(expect.arrayContaining([earlier, evening, energy]));
  });
});

describe('deleting', () => {
  it('is refused while a Recipe uses the item, listing those Recipes, and keeps Entries intact', async () => {
    const butter: Food = { id: 'butter', name: 'Butter', baseUnit: 'g', per100: { fat: 82 }, servings: [], source: 'custom' };
    const roux: Recipe = { id: 'roux', name: 'Roux', servings: 1, ingredients: [{ kind: 'food', foodId: 'butter', amount: 50 }] };
    const sauce: Recipe = { id: 'sauce', name: 'Sauce', servings: 2, ingredients: [{ kind: 'recipe', recipeId: 'roux', servings: 1 }] };
    const portion: Portion = { foodId: 'butter', name: 'Butter', baseUnit: 'g', amount: 10, per100: { fat: 82 } };
    const snack: Entry = { id: 'butter-snack', kind: 'food', time: '2026-11-10T10:00', occasion: 'snacks', portion };
    await saveFood(butter);
    await saveRecipe(roux);
    await saveRecipe(sauce);
    await saveEntry(snack);

    expect(await deleteFood('butter')).toEqual({ ok: false, refusal: { reason: 'usedBy', recipes: [roux] } });
    expect(await deleteRecipe('roux')).toEqual({ ok: false, refusal: { reason: 'usedBy', recipes: [sauce] } });
    expect(await searchFoods('butter')).toEqual([butter]);

    expect(await deleteRecipe('sauce')).toEqual({ ok: true, value: undefined });
    expect(await deleteRecipe('roux')).toEqual({ ok: true, value: undefined });
    expect(await deleteFood('butter')).toEqual({ ok: true, value: undefined });

    expect(await searchFoods('butter')).toEqual([]);
    expect(await searchRecipes('roux')).toEqual([]);
    expect(await readEntriesOfDay('2026-11-10')).toEqual([snack]);
  });
});
