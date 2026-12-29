import { describe, expect, it } from 'vitest';
import { ingredientAmounts } from '../domain/amountList';
import type { Ingredient } from '../domain/recipes';
import { amountList } from './amountList.svelte';

const oats: Ingredient = { kind: 'food', foodId: 'oats', amount: 50 };
const milk: Ingredient = { kind: 'food', foodId: 'milk', amount: 200 };
const granola: Ingredient = { kind: 'recipe', recipeId: 'granola', servings: 1 };

describe('amountList', () => {
  it('gives back the items it opened with', () => {
    expect(amountList([oats, milk], ingredientAmounts).items).toEqual([oats, milk]);
  });

  it('takes an entered amount', () => {
    const list = amountList([oats, milk], ingredientAmounts);

    list.rows[1].input = { quantity: 250, unit: 'baseUnit' };

    expect(list.items).toEqual([oats, { ...milk, amount: 250 }]);
  });

  it('has no items while a row has no valid amount', () => {
    const list = amountList([oats], ingredientAmounts);

    list.rows[0].input = { quantity: null, unit: 'baseUnit' };

    expect(list.items).toBeUndefined();
  });

  it('scales every entered quantity in its own Unit, rounded, an empty one staying empty', () => {
    const list = amountList([oats, milk, granola], ingredientAmounts);
    const glass = { name: 'glass', amount: 200 };
    list.rows[1].input = { quantity: 1, unit: glass };
    list.rows[2].input = { quantity: null, unit: 'baseUnit' };

    list.scale(3, 2);

    const inputs = list.rows.map((row) => row.input);
    expect(inputs).toEqual([
      { quantity: 33.33, unit: 'baseUnit' },
      { quantity: 0.67, unit: glass },
      { quantity: null, unit: 'baseUnit' },
    ]);
  });

  it('adds and removes items', () => {
    const list = amountList([oats, milk], ingredientAmounts);

    list.add(granola);
    list.remove(0);

    expect(list.items).toEqual([milk, granola]);
  });
});
