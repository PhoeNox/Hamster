import { describe, expect, it } from 'vitest';
import { ingredientRow, recipeFromForm } from './recipeForm';
import type { Recipe } from './recipes';

const flour = { name: 'Cup', amount: 120 };

function bread(): Recipe {
  return {
    id: 'bread',
    name: 'Bread',
    servings: 8,
    ingredients: [
      { kind: 'food', foodId: 'flour', amount: 500 },
      { kind: 'recipe', recipeId: 'sourdough', servings: 2 },
    ],
  };
}

describe('ingredientRow', () => {
  it('opens a Food Ingredient in the Base Unit', () => {
    const row = ingredientRow({ kind: 'food', foodId: 'flour', amount: 500 });

    expect(row.input).toEqual({ quantity: 500, unit: 'baseUnit' });
  });

  it('opens a nested Recipe with its Servings as the quantity', () => {
    const row = ingredientRow({ kind: 'recipe', recipeId: 'sourdough', servings: 2 });

    expect(row.input).toEqual({ quantity: 2, unit: 'baseUnit' });
  });
});

describe('recipeFromForm', () => {
  it('gives back the Recipe unchanged when nothing was edited', () => {
    const recipe = bread();
    const rows = recipe.ingredients.map(ingredientRow);

    expect(recipeFromForm(recipe, { name: recipe.name, servings: recipe.servings, rows })).toEqual(recipe);
  });

  it('trims the name and takes the yielded Servings', () => {
    const rows = bread().ingredients.map(ingredientRow);

    const edited = recipeFromForm(bread(), { name: ' Rye bread  ', servings: 10, rows });

    expect(edited).toMatchObject({ id: 'bread', name: 'Rye bread', servings: 10 });
  });

  it('takes each row’s amount, converting a Serving to the Base Unit', () => {
    const [flourRow, sourdoughRow] = bread().ingredients.map(ingredientRow);
    const rows = [
      { ...flourRow, input: { quantity: 3, unit: flour } },
      { ...sourdoughRow, input: { quantity: 1.5, unit: 'baseUnit' as const } },
    ];

    const edited = recipeFromForm(bread(), { name: 'Bread', servings: 8, rows });

    expect(edited?.ingredients).toEqual([
      { kind: 'food', foodId: 'flour', amount: 360 },
      { kind: 'recipe', recipeId: 'sourdough', servings: 1.5 },
    ]);
  });

  it('has no Recipe while a row has no valid amount', () => {
    const [flourRow, sourdoughRow] = bread().ingredients.map(ingredientRow);
    const rows = [flourRow, { ...sourdoughRow, input: { quantity: null, unit: 'baseUnit' as const } }];

    expect(recipeFromForm(bread(), { name: 'Bread', servings: 8, rows })).toBeUndefined();
  });
});
