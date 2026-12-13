import { describe, expect, it } from 'vitest';
import { catalogOf, ingredientFood, ingredientRecipe } from './catalog';
import type { Food } from './foods';
import type { Recipe } from './recipes';

const flour: Food = { id: 'flour', name: 'Flour', baseUnit: 'g', per100: { energy: 350 }, servings: [], source: 'custom' };
const dough: Recipe = { id: 'dough', name: 'Dough', servings: 2, ingredients: [] };

describe('the Catalog', () => {
  it('looks up a Food or Recipe by id', () => {
    const catalog = catalogOf([flour], [dough]);

    expect(catalog.food('flour')).toEqual(flour);
    expect(catalog.recipe('dough')).toEqual(dough);
  });

  it('has no Food or Recipe for an unknown id', () => {
    const catalog = catalogOf([flour], [dough]);

    expect(catalog.food('dough')).toBeUndefined();
    expect(catalog.recipe('flour')).toBeUndefined();
  });

  it('fails naming the missing Food or Recipe an Ingredient uses', () => {
    const catalog = catalogOf([flour], [dough]);

    expect(ingredientFood(catalog, 'flour')).toEqual(flour);
    expect(ingredientRecipe(catalog, 'dough')).toEqual(dough);
    expect(() => ingredientFood(catalog, 'salt')).toThrow('Food salt is missing');
    expect(() => ingredientRecipe(catalog, 'sauce')).toThrow('Recipe sauce is missing');
  });
});
