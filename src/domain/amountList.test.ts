import { describe, expect, it } from 'vitest';
import { amountItems, amountRow, ingredientAmounts, portionAmounts, type Catalog } from './amountList';
import type { Portion } from './diary';
import type { Food } from './foods';
import type { Ingredient, Recipe } from './recipes';

const slice = { name: 'Slice', amount: 40 };
const cup = { name: 'Cup', amount: 120 };

const flour: Food = {
  id: 'flour',
  name: 'Flour',
  baseUnit: 'g',
  servings: [cup],
  per100: { energy: 350 },
  source: 'custom',
};
const sourdough: Recipe = { id: 'sourdough', name: 'Sourdough', servings: 4, ingredients: [] };
const catalog: Catalog = { foods: new Map([['flour', flour]]), recipes: new Map([['sourdough', sourdough]]) };

function portion(foodId: string, amount: number): Portion {
  return { foodId, name: foodId, baseUnit: 'g', amount, per100: { energy: 250 } };
}

const flourIngredient: Ingredient = { kind: 'food', foodId: 'flour', amount: 500 };
const sourdoughIngredient: Ingredient = { kind: 'recipe', recipeId: 'sourdough', servings: 2 };

describe('amountRow', () => {
  it('opens a Portion in the Base Unit', () => {
    expect(amountRow(portionAmounts, portion('bread', 80)).input).toEqual({ quantity: 80, unit: 'baseUnit' });
  });

  it('opens a Food Ingredient in the Base Unit', () => {
    expect(amountRow(ingredientAmounts, flourIngredient).input).toEqual({ quantity: 500, unit: 'baseUnit' });
  });

  it('opens a nested Recipe with its Servings as the quantity', () => {
    expect(amountRow(ingredientAmounts, sourdoughIngredient).input).toEqual({ quantity: 2, unit: 'baseUnit' });
  });
});

describe('amountItems', () => {
  it('gives back the items unchanged when nothing was edited', () => {
    const portions = [portion('bread', 80), portion('butter', 10)];
    const rows = portions.map((item) => amountRow(portionAmounts, item));

    expect(amountItems(portionAmounts, rows)).toEqual(portions);
  });

  it('takes each Portion’s amount, converting a Serving to the Base Unit', () => {
    const [bread, butter] = [portion('bread', 80), portion('butter', 10)].map((item) => amountRow(portionAmounts, item));
    const rows = [{ ...bread, input: { quantity: 3, unit: slice } }, butter];

    expect(amountItems(portionAmounts, rows)).toEqual([portion('bread', 120), portion('butter', 10)]);
  });

  it('takes a Food Ingredient’s amount and a nested Recipe’s Servings', () => {
    const [flourRow, sourdoughRow] = [flourIngredient, sourdoughIngredient].map((item) => amountRow(ingredientAmounts, item));
    const rows = [
      { ...flourRow, input: { quantity: 3, unit: cup } },
      { ...sourdoughRow, input: { quantity: 1.5, unit: 'baseUnit' as const } },
    ];

    expect(amountItems(ingredientAmounts, rows)).toEqual([
      { kind: 'food', foodId: 'flour', amount: 360 },
      { kind: 'recipe', recipeId: 'sourdough', servings: 1.5 },
    ]);
  });

  it('has no items while a row has no valid amount', () => {
    const [bread, butter] = [portion('bread', 80), portion('butter', 10)].map((item) => amountRow(portionAmounts, item));
    const rows = [bread, { ...butter, input: { quantity: null, unit: 'baseUnit' as const } }];

    expect(amountItems(portionAmounts, rows)).toBeUndefined();
  });
});

describe('portionAmounts', () => {
  it('makes a Portion of a picked Food', () => {
    expect(portionAmounts.ofFood(flour, 200)).toEqual({ foodId: 'flour', name: 'Flour', baseUnit: 'g', amount: 200, per100: { energy: 350 } });
  });

  it('shows a Portion with its own name and Base Unit and its Food’s Servings', () => {
    const logged = { ...portion('flour', 80), name: 'Old flour' };

    expect(portionAmounts.view(logged, catalog)).toEqual({
      name: 'Old flour',
      units: { kind: 'food', baseUnit: 'g', servings: [cup] },
    });
  });

  it('shows a Portion of a deleted Food without Servings', () => {
    expect(portionAmounts.view(portion('gone', 80), catalog).units).toEqual({ kind: 'food', baseUnit: 'g', servings: [] });
  });
});

describe('ingredientAmounts', () => {
  it('makes an Ingredient of a picked Food, and one Serving of a picked Recipe', () => {
    expect(ingredientAmounts.ofFood(flour, 200)).toEqual({ kind: 'food', foodId: 'flour', amount: 200 });
    expect(ingredientAmounts.ofRecipe?.(sourdough)).toEqual({ kind: 'recipe', recipeId: 'sourdough', servings: 1 });
  });

  it('shows a Food Ingredient in its Food’s Units', () => {
    expect(ingredientAmounts.view(flourIngredient, catalog)).toEqual({
      name: 'Flour',
      units: { kind: 'food', baseUnit: 'g', servings: [cup] },
    });
  });

  it('shows a nested Recipe in its Servings', () => {
    expect(ingredientAmounts.view(sourdoughIngredient, catalog)).toEqual({
      name: 'Sourdough',
      units: { kind: 'recipeServings' },
    });
  });
});
