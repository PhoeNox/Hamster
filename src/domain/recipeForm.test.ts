import { describe, expect, it } from 'vitest';
import { recipeFromForm } from './recipeForm';
import type { Ingredient, Recipe } from './recipes';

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

describe('recipeFromForm', () => {
  it('gives back the Recipe unchanged when nothing was edited', () => {
    const recipe = bread();

    expect(recipeFromForm(recipe, { name: recipe.name, servings: recipe.servings, ingredients: recipe.ingredients })).toEqual(recipe);
  });

  it('trims the name and takes the yielded Servings and Ingredients', () => {
    const ingredients: Ingredient[] = [{ kind: 'food', foodId: 'rye', amount: 400 }];

    const edited = recipeFromForm(bread(), { name: ' Rye bread  ', servings: 10, ingredients });

    expect(edited).toEqual({ id: 'bread', name: 'Rye bread', servings: 10, ingredients });
  });

  it('has no Recipe while an Ingredient has no valid amount', () => {
    expect(recipeFromForm(bread(), { name: 'Bread', servings: 8, ingredients: undefined })).toBeUndefined();
  });
});
